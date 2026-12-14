[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/MarianoBB1988/Deprelo_v0)

# Sistema de Gestión de Activos Fijos - Deprelo v0

## Arquitectura de Datos Multiinquilino

El sistema implementa un estricto aislamiento de datos que garantiza que los usuarios solo accedan a sus propios activos y datos relacionados a través de un aislamiento consistente con filtrado de `usuario_id` en todas las operaciones de la base de datos.

### Características principales:
- **Aislamiento de datos**: Cada usuario solo puede acceder a sus propios activos
- **Seguridad por usuario**: Filtrado consistente basado en `usuario_id`
- **Operaciones seguras**: Todas las consultas a la base de datos implementan el filtrado multiinquilino

## Gestión de Configuración y Entorno

El sistema utiliza una configuración basada en el entorno para administrar conexiones de bases de datos, secretos de autenticación y configuraciones de implementación en entornos de desarrollo y producción.

### Puesta en marcha

1. `npm install` (el archivo `.npmrc` ya activa `legacy-peer-deps`).
2. Copiar `.env.example` a `.env.local` y completar los valores.
3. Crear la base con los scripts de `database/` (`schema.sql`, `parametros_anuales.sql`,
   `migrate_multi_tenant_fixed.sql`, `add_google_auth.sql`, `migrate_unique_por_usuario.sql`).
4. `npm run dev`

### Variables de Configuración

| Categoría | Variables | Propósito |
|-----------|-----------|-----------|
| Base de datos | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión MySQL |
| Sesiones | `JWT_SECRET` | Firma de la cookie de sesión. Obligatoria, 32+ caracteres aleatorios |
| Google Sign-In | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Opcional. Sin ella no se muestra el botón de Google |

Los archivos `.env*` reales no se versionan; la plantilla es `.env.example`.

## Flujo de Trabajo de Desarrollo e Implementación

La aplicación se integra con **v0.dev** para el desarrollo y **Vercel** para la implementación de producción, proporcionando sincronización automatizada y capacidades de implementación continua.

### Tecnologías integradas:
- **v0.dev**: Plataforma de desarrollo
- **Vercel**: Implementación de producción
- **Sincronización automatizada**: Flujo continuo entre desarrollo y producción
- **Implementación continua**: Despliegues automáticos

## Visión General del Sistema

Esta documentación establece las bases para comprender el **Sistema de Gestión de Activos Fijos**. El sistema combina tecnologías web modernas con capacidades integrales de gestión de activos, proporcionando una plataforma segura para múltiples inquilinos para el seguimiento de activos fijos y la presentación de informes financieros.

### Características del sistema:
- **Gestión de activos fijos**: Seguimiento completo de activos
- **Informes financieros**: Capacidades de reporting integradas
- **Arquitectura multiinquilino**: Soporte para múltiples usuarios
- **Seguridad avanzada**: Aislamiento de datos por usuario
- **Tecnologías modernas**: Stack web actualizado

---

> **Nota**: Para obtener detalles de implementación de componentes específicos, consulte las secciones dedicadas en esta documentación.
