const mysql = require('mysql2/promise');

async function testCategoriaCreation() {
  console.log('🧪 Testing categoria creation after fix...\n');

  // 1. Test crear categoría via API
  console.log('1️⃣ Testing categoria creation via API...');
  
  try {
    const response = await fetch('http://localhost:3000/api/categorias', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': 'auth-token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoiYWRtaW5AZGVwcmVsby5jb20iLCJub21icmUiOiJBZG1pbiIsInJvbCI6ImFkbWluIiwiaWF0IjoxNzU4MzM1ODI3LCJleHAiOjE3NTg0MjIyMjd9.yfbo_MS5GcejXzOuwmdA_yVNEcGYc_YBR6JporjKj20'
      },
      body: JSON.stringify({
        nombre: 'Test Categoria Fixed',
        descripcion: 'Categoria de prueba después del fix'
      })
    });

    const result = await response.json();
    console.log('Response Status:', response.status);
    console.log('Response Data:', result);

    if (result.success) {
      console.log('✅ Categoria created successfully');
      console.log('   ID:', result.data.id);
      console.log('   Name:', result.data.nombre);
      
      // 2. Verificar en base de datos
      console.log('\n2️⃣ Verifying in database...');
      const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'deprelo_v0'
      });

      const [rows] = await connection.execute(
        'SELECT * FROM categorias WHERE id = ?',
        [result.data.id]
      );

      console.log('Database record:', rows[0]);
      
      await connection.end();
      console.log('✅ Test completed successfully!');
    } else {
      console.log('❌ Failed to create categoria:', result.error);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Ejecutar test
testCategoriaCreation();