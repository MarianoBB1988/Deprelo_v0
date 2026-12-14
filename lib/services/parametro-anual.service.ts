import { executeQuery, getSql, toPostgresPlaceholders } from '@/lib/database'

export interface ParametroAnual {
  id: number
  categoria_id: number
  categoria_nombre: string
  anio_fiscal: number
  vida_util_anos: number
  metodo_amortizacion: string
  valor_residual_porcentaje: number | string
  tasa_anual_porcentaje: number | string
  coeficiente_ajuste: number | string
  activo: boolean
  fecha_creacion: string
  fecha_actualizacion: string
}

export interface CrearParametroAnual {
  categoria_id: number
  anio_fiscal: number
  vida_util_anos: number
  metodo_amortizacion: string
  valor_residual_porcentaje: number
  tasa_anual_porcentaje: number
  coeficiente_ajuste: number
}

const COLUMNAS = `
  cpa.id,
  cpa.categoria_id,
  c.nombre as categoria_nombre,
  cpa.anio_fiscal,
  cpa.vida_util_anos,
  cpa.metodo_amortizacion,
  cpa.valor_residual_porcentaje,
  cpa.tasa_anual_porcentaje,
  cpa.coeficiente_ajuste,
  cpa.activo,
  cpa.fecha_creacion,
  cpa.fecha_actualizacion`

export class ParametroAnualService {

  static async obtenerParametrosPorAño(año: number, userId: string): Promise<ParametroAnual[]> {
    return executeQuery<ParametroAnual>(
      `SELECT ${COLUMNAS}
        FROM categoria_parametros_anuales cpa
        JOIN categorias c ON cpa.categoria_id = c.id
        WHERE cpa.anio_fiscal = ? AND cpa.activo = TRUE AND cpa.usuario_id = ?
        ORDER BY c.nombre`,
      [año, userId]
    )
  }

  // Parámetros vigentes: los del último año fiscal <= al año pedido
  static async obtenerParametrosPorCategoria(categoriaId: number, año: number, userId: string): Promise<ParametroAnual | null> {
    const rows = await executeQuery<ParametroAnual>(
      `SELECT ${COLUMNAS}
        FROM categoria_parametros_anuales cpa
        JOIN categorias c ON cpa.categoria_id = c.id
        WHERE cpa.categoria_id = ?
          AND cpa.anio_fiscal <= ?
          AND cpa.activo = TRUE
          AND cpa.usuario_id = ?
        ORDER BY cpa.anio_fiscal DESC
        LIMIT 1`,
      [categoriaId, año, userId]
    )
    return rows[0] ?? null
  }

  static async crearParametro(parametro: CrearParametroAnual, userId: string): Promise<number> {
    // La categoría tiene que ser del usuario
    const categoria = await executeQuery(
      'SELECT id FROM categorias WHERE id = ? AND usuario_id = ? AND activo = TRUE',
      [parametro.categoria_id, userId]
    )
    if (categoria.length === 0) {
      throw new Error('La categoría no existe')
    }

    const existing = await executeQuery(
      'SELECT id FROM categoria_parametros_anuales WHERE categoria_id = ? AND anio_fiscal = ? AND usuario_id = ?',
      [parametro.categoria_id, parametro.anio_fiscal, userId]
    )
    if (existing.length > 0) {
      throw new Error(`Ya existen parámetros para la categoría ${parametro.categoria_id} en el año ${parametro.anio_fiscal}`)
    }

    const result = await executeQuery<{ id: number }>(
      `INSERT INTO categoria_parametros_anuales
        (categoria_id, anio_fiscal, vida_util_anos, metodo_amortizacion,
         valor_residual_porcentaje, tasa_anual_porcentaje, coeficiente_ajuste, usuario_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING id`,
      [
        parametro.categoria_id,
        parametro.anio_fiscal,
        parametro.vida_util_anos,
        parametro.metodo_amortizacion,
        parametro.valor_residual_porcentaje,
        parametro.tasa_anual_porcentaje,
        parametro.coeficiente_ajuste,
        userId
      ]
    )
    return result[0].id
  }

  static async actualizarParametro(id: number, parametro: Partial<CrearParametroAnual>, userId: string): Promise<void> {
    const campos: string[] = []
    const valores: any[] = []

    if (parametro.vida_util_anos !== undefined) {
      campos.push('vida_util_anos = ?')
      valores.push(parametro.vida_util_anos)
    }
    if (parametro.metodo_amortizacion !== undefined) {
      campos.push('metodo_amortizacion = ?')
      valores.push(parametro.metodo_amortizacion)
    }
    if (parametro.valor_residual_porcentaje !== undefined) {
      campos.push('valor_residual_porcentaje = ?')
      valores.push(parametro.valor_residual_porcentaje)
    }
    if (parametro.tasa_anual_porcentaje !== undefined) {
      campos.push('tasa_anual_porcentaje = ?')
      valores.push(parametro.tasa_anual_porcentaje)
    }
    if (parametro.coeficiente_ajuste !== undefined) {
      campos.push('coeficiente_ajuste = ?')
      valores.push(parametro.coeficiente_ajuste)
    }

    if (campos.length === 0) {
      throw new Error('No hay campos para actualizar')
    }

    valores.push(id, userId)
    await executeQuery(
      `UPDATE categoria_parametros_anuales SET ${campos.join(', ')} WHERE id = ? AND usuario_id = ?`,
      valores
    )
  }

  static async eliminarParametro(id: number, userId: string): Promise<void> {
    await executeQuery(
      'UPDATE categoria_parametros_anuales SET activo = FALSE WHERE id = ? AND usuario_id = ?',
      [id, userId]
    )
  }

  static async copiarParametrosAño(añoOrigen: number, añoDestino: number, userId: string, coeficienteAjuste: number = 1.0): Promise<{ copiados: number }> {
    return getSql().begin(async (tx) => {
      const existing = await tx.unsafe(
        toPostgresPlaceholders(
          'SELECT COUNT(*) as count FROM categoria_parametros_anuales WHERE anio_fiscal = ? AND activo = TRUE AND usuario_id = ?'
        ),
        [añoDestino, userId]
      )
      if (Number(existing[0].count) > 0) {
        throw new Error(`Ya existen parámetros para el año ${añoDestino}`)
      }

      const inserted = await tx.unsafe(
        toPostgresPlaceholders(
          `INSERT INTO categoria_parametros_anuales
            (categoria_id, anio_fiscal, vida_util_anos, metodo_amortizacion,
             valor_residual_porcentaje, tasa_anual_porcentaje, coeficiente_ajuste, usuario_id)
            SELECT
              categoria_id,
              ?::int,
              vida_util_anos,
              metodo_amortizacion,
              valor_residual_porcentaje,
              tasa_anual_porcentaje,
              coeficiente_ajuste * ?::numeric,
              usuario_id
            FROM categoria_parametros_anuales
            WHERE anio_fiscal = ? AND activo = TRUE AND usuario_id = ?
            RETURNING id`
        ),
        [añoDestino, coeficienteAjuste, añoOrigen, userId]
      )
      return { copiados: inserted.length }
    })
  }

  static async obtenerAñosDisponibles(userId: string): Promise<number[]> {
    const rows = await executeQuery<{ anio_fiscal: number }>(
      `SELECT DISTINCT anio_fiscal
        FROM categoria_parametros_anuales
        WHERE activo = TRUE AND usuario_id = ?
        ORDER BY anio_fiscal DESC`,
      [userId]
    )
    return rows.map((row) => row.anio_fiscal)
  }
}
