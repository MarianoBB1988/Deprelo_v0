// Test para diagnosticar el problema de creación de categorías
console.log('🧪 Diagnosticando problema de creación de categorías...');

async function diagnosticarCategorias() {
  try {
    // 1. Autenticarse primero
    console.log('\n1️⃣ Autenticándose...');
    const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'contador@test.com',
        password: 'password'
      })
    });

    const loginData = await loginResponse.json();
    console.log('   Login:', loginData.ok ? '✅' : '❌', loginData.error || 'Exitoso');

    if (!loginData.ok) {
      console.log('❌ No se pudo autenticar, abortando diagnóstico');
      return;
    }

    // Obtener cookies
    const cookies = loginResponse.headers.get('set-cookie');
    console.log('   Cookies obtenidas:', cookies ? '✅' : '❌');

    // 2. Verificar categorías existentes
    console.log('\n2️⃣ Verificando categorías existentes...');
    const categoriasResponse = await fetch('http://localhost:3000/api/categorias', {
      headers: {
        'Cookie': cookies
      }
    });

    const categoriasData = await categoriasResponse.json();
    console.log('   Status:', categoriasResponse.status);
    console.log('   Éxito:', categoriasData.success);
    console.log('   Categorías existentes:', categoriasData.data?.length || 0);

    if (categoriasData.data && categoriasData.data.length > 0) {
      console.log('   Ejemplo de categoría:', categoriasData.data[0]);
    }

    // 3. Intentar crear una categoría nueva
    console.log('\n3️⃣ Intentando crear nueva categoría...');
    const nuevaCategoria = {
      nombre: `Categoría Test ${Date.now()}`,
      descripcion: 'Categoría de prueba para diagnóstico'
    };

    console.log('   Datos a enviar:', JSON.stringify(nuevaCategoria, null, 2));

    const crearResponse = await fetch('http://localhost:3000/api/categorias', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookies
      },
      body: JSON.stringify(nuevaCategoria)
    });

    const crearData = await crearResponse.json();
    console.log('   Status de creación:', crearResponse.status);
    console.log('   Respuesta completa:', JSON.stringify(crearData, null, 2));

    if (crearData.success) {
      console.log('   ✅ Categoría creada exitosamente');
      console.log('   ID:', crearData.data?.id);
    } else {
      console.log('   ❌ Error creando categoría:', crearData.error);
    }

    // 4. Verificar estructura de la tabla categorias
    console.log('\n4️⃣ Verificando estructura de tabla categorías...');
    
    const mysql = require('mysql2/promise');
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root', 
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'deprelo_v0'
    });

    try {
      const [columns] = await connection.execute('DESCRIBE categorias');
      console.log('   Estructura de tabla categorias:');
      columns.forEach((col, i) => {
        const nullable = col.Null === 'YES' ? '(nullable)' : '(required)';
        const defaultVal = col.Default !== null ? ` default: ${col.Default}` : '';
        console.log(`     ${i+1}. ${col.Field}: ${col.Type} ${nullable}${defaultVal}`);
      });

      // Verificar datos existentes
      const [categorias] = await connection.execute(
        'SELECT id, nombre, usuario_id, activo FROM categorias ORDER BY id DESC LIMIT 5'
      );
      console.log('\n   Últimas 5 categorías en la BD:');
      categorias.forEach((cat, i) => {
        console.log(`     ${i+1}. ID: ${cat.id}, Nombre: "${cat.nombre}", Usuario: ${cat.usuario_id}, Activo: ${cat.activo}`);
      });

    } finally {
      await connection.end();
    }

    console.log('\n🎯 Diagnóstico completo');

  } catch (error) {
    console.error('❌ Error durante el diagnóstico:', error.message);
    console.error('Stack:', error.stack);
  }
}

diagnosticarCategorias();