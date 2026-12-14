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

La base de datos y el login están en **Supabase** (Postgres + Supabase Auth).

1. `npm install` (el archivo `.npmrc` ya activa `legacy-peer-deps`).
2. Copiar `.env.example` a `.env.local` y completar los valores.
3. Aplicar el esquema: `npx supabase link --project-ref <ref>` y `npx supabase db push`
   (o pegar `supabase/migrations/*.sql` en el SQL Editor de Supabase).
4. `npm run dev`

Para desarrollo local con Docker: `npx supabase start` levanta Postgres y Auth
locales y aplica las migraciones; `npx supabase status` muestra las claves.

### Variables de Configuración

| Categoría | Variables | Propósito |
|-----------|-----------|-----------|
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Cliente de Supabase (login, sesión). Públicas |
| Base de datos | `DATABASE_URL` | Conexión del servidor a Postgres (pooler, puerto 6543) |
| Google | `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED` | Muestra el botón de Google. El proveedor se configura en Supabase |
| Scripts | `SUPABASE_SECRET_KEY` | Solo para `scripts/`. Nunca en el servidor web |

Los archivos `.env*` reales no se versionan; las plantillas son `.env.example` y `.env.migracion.example`.

### Migración desde MySQL

`scripts/migrar-mysql-a-supabase.mjs` copia usuarios (conservando contraseñas) y datos.
Ver instrucciones en el encabezado del script. Probar primero con `--dry-run`.

### Usuarios

- Alta manual: `node --env-file=.env.local scripts/create-user.js <email> <password> <nombre> [apellido] [rol]`
- Desactivar: `update perfiles set activo = false where email = '...'` (el usuario no puede entrar).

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
