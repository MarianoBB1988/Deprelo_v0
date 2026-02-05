// Test completo del flujo de suscripciones
console.log('🧪 Probando flujo completo de suscripciones...');

async function testSubscriptionFlow() {
  try {
    // 1. Autenticarse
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
      console.log('❌ No se pudo autenticar, abortando prueba');
      return;
    }

    // Obtener cookies
    const cookies = loginResponse.headers.get('set-cookie');
    console.log('   Cookies obtenidas:', cookies ? '✅' : '❌');

    // 2. Verificar estado inicial (sin suscripción)
    console.log('\n2️⃣ Verificando estado inicial...');
    const statusResponse1 = await fetch('http://localhost:3000/api/subscription-status', {
      headers: {
        'Cookie': cookies
      }
    });

    const statusData1 = await statusResponse1.json();
    console.log('   Estado inicial:');
    console.log('     - Suscripción activa:', statusData1.data?.hasActiveSubscription || false);
    console.log('     - Período expirado:', statusData1.data?.isTrialExpired || false);
    console.log('     - Puede usar app:', statusData1.data?.canUseApp || false);
    console.log('     - Días restantes:', statusData1.data?.trialDaysLeft || 0);

    // 3. Simular creación de suscripción exitosa en base de datos
    console.log('\n3️⃣ Simulando creación de suscripción...');
    
    // Insertar directamente en la BD para la prueba
    const mysql = require('mysql2/promise');
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root', 
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'deprelo_v0'
    });

    // Obtener user_id del usuario autenticado
    const [users] = await connection.execute(
      'SELECT id FROM usuarios WHERE email = ?',
      ['contador@test.com']
    );

    if (users.length === 0) {
      console.log('❌ Usuario no encontrado');
      return;
    }

    const userId = users[0].id;

    // Verificar si ya existe una suscripción
    const [existingSubs] = await connection.execute(
      'SELECT id FROM subscriptions WHERE user_id = ?',
      [userId]
    );

    if (existingSubs.length > 0) {
      console.log('   ⚠️ Ya existe suscripción, actualizando...');
      await connection.execute(
        `UPDATE subscriptions 
         SET status = 'active', 
             next_charge_at = DATE_ADD(NOW(), INTERVAL 1 MONTH),
             updated_at = NOW()
         WHERE user_id = ?`,
        [userId]
      );
    } else {
      console.log('   ➕ Creando nueva suscripción...');
      await connection.execute(
        `INSERT INTO subscriptions 
         (user_id, user_email, customer_id, card_id, payment_method_id, card_last_four, 
          amount, currency, status, next_charge_at, last_payment_id, retry_count) 
         VALUES (?, ?, 'test_customer', 'test_card', 'visa', '1234', 
                 1000, 'UYU', 'active', DATE_ADD(NOW(), INTERVAL 1 MONTH), 123456, 0)`,
        [userId, 'contador@test.com']
      );
    }

    await connection.end();
    console.log('   ✅ Suscripción creada/actualizada');

    // 4. Verificar estado después de suscripción
    console.log('\n4️⃣ Verificando estado después de suscripción...');
    const statusResponse2 = await fetch('http://localhost:3000/api/subscription-status', {
      headers: {
        'Cookie': cookies
      }
    });

    const statusData2 = await statusResponse2.json();
    console.log('   Estado final:');
    console.log('     - Suscripción activa:', statusData2.data?.hasActiveSubscription || false);
    console.log('     - Período expirado:', statusData2.data?.isTrialExpired || false);
    console.log('     - Puede usar app:', statusData2.data?.canUseApp || false);
    console.log('     - Días restantes:', statusData2.data?.trialDaysLeft || 0);

    if (statusData2.data?.subscriptionInfo) {
      console.log('     - Info suscripción:');
      console.log('       * ID:', statusData2.data.subscriptionInfo.id);
      console.log('       * Estado:', statusData2.data.subscriptionInfo.status);
    }

    // 5. Resultado final
    console.log('\n🎯 Resultado de la prueba:');
    const problemFixed = statusData2.data?.canUseApp === true;
    console.log('   - Problema corregido:', problemFixed ? '✅ SÍ' : '❌ NO');
    
    if (problemFixed) {
      console.log('   ✅ ¡Perfecto! El usuario con suscripción activa puede usar la app');
    } else {
      console.log('   ❌ Aún hay problemas con la verificación de suscripción');
    }

  } catch (error) {
    console.error('❌ Error durante la prueba:', error.message);
  }
}

testSubscriptionFlow();