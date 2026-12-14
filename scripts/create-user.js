#!/usr/bin/env node
/**
 * Crea (o actualiza la contraseña de) un usuario en Supabase Auth y fija su rol.
 *
 * Uso:
 *   node --env-file=.env.local scripts/create-user.js <email> <password> <nombre> [apellido] [rol]
 *
 * Requiere SUPABASE_SECRET_KEY (clave service_role) además de las variables de la app.
 */
const { createClient } = require('@supabase/supabase-js');
const postgres = require('postgres').default;

async function main() {
  const [email, password, nombre, apellido = '', rol = 'contador'] = process.argv.slice(2);
  if (!email || !password || !nombre) {
    console.log('Uso: node --env-file=.env.local scripts/create-user.js <email> <password> <nombre> [apellido] [rol]');
    process.exit(1);
  }
  if (!['admin', 'contador'].includes(rol)) {
    console.error('El rol debe ser admin o contador');
    process.exit(1);
  }

  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret || !process.env.DATABASE_URL) {
    console.error('Faltan SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY o DATABASE_URL');
    process.exit(1);
  }

  const supabase = createClient(url, secret, { auth: { persistSession: false } });
  const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
  const emailNorm = email.trim().toLowerCase();

  try {
    const [perfil] = await sql`select id from public.perfiles where lower(email) = ${emailNorm}`;
    let id = perfil && perfil.id;

    if (id) {
      const { error } = await supabase.auth.admin.updateUserById(id, { password });
      if (error) throw error;
      console.log('Usuario existente: contraseña actualizada');
    } else {
      const { data, error } = await supabase.auth.admin.createUser({
        email: emailNorm,
        password,
        email_confirm: true,
        user_metadata: { nombre, apellido },
      });
      if (error) throw error;
      id = data.user.id;
      console.log('Usuario creado');
    }

    await sql`update public.perfiles set nombre = ${nombre}, apellido = ${apellido}, rol = ${rol}, activo = true where id = ${id}`;
    console.log({ id, email: emailNorm, nombre, apellido, rol });
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error('Error:', e.message);
  process.exit(1);
});
