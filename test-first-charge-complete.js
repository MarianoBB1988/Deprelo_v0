const https = require('https');

async function createValidCardToken() {
  try {
    console.log('🔑 Creando token de tarjeta válido para pruebas...');
    
    const accessToken = process.env.MP_ACCESS_TOKEN || 'TEST-1782463632476086-041409-4c0e131b8bd3ad5090bb715e59cf6b8c-1907866204';
    
    const cardData = {
      card_number: "4509953566233704", // Visa de prueba
      security_code: "123",
      expiration_month: 12,
      expiration_year: 2025,
      cardholder: {
        name: "JUAN PEREZ",
        identification: {
          type: "CI",
          number: "12345672"
        }
      }
    };

    console.log('📤 Datos de tarjeta para tokenizar:', JSON.stringify(cardData, null, 2));

    const response = await fetch(
      'https://api.mercadopago.com/v1/card_tokens',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(cardData)
      }
    );

    console.log('📥 Respuesta del tokenizador:');
    console.log('Status:', response.status);
    
    const responseJson = await response.json();
    console.log('Response:', JSON.stringify(responseJson, null, 2));
    
    if (response.ok && responseJson.id) {
      console.log('\n✅ Token creado exitosamente!');
      console.log('🎫 Token:', responseJson.id);
      console.log('💳 Payment Method ID:', responseJson.payment_method_id);
      
      return {
        token: responseJson.id,
        payment_method_id: responseJson.payment_method_id
      };
    } else {
      console.log('❌ Error creando token');
      return null;
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    return null;
  }
}

// Función para probar el endpoint con token válido
async function testWithValidToken() {
  const tokenData = await createValidCardToken();
  
  if (!tokenData) {
    console.log('❌ No se pudo crear token válido, abortando prueba');
    return;
  }
  
  console.log('\n🧪 Probando endpoint con token válido...');
  
  const payload = {
    token: tokenData.token,
    payment_method_id: tokenData.payment_method_id,
    installments: 1,
    issuer_id: null,
    payer: {
      email: "test@example.com",
      identification: {
        type: "CI",
        number: "12345672"
      }
    }
  };

  console.log('📤 Payload final:', JSON.stringify(payload, null, 2));

  try {
    const response = await fetch(
      'http://localhost:3000/api/subscriptions/first-charge',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      }
    );

    console.log('\n📥 Respuesta del endpoint:');
    console.log('Status:', response.status);
    
    const responseText = await response.text();
    console.log('Response Text:', responseText);
    
    try {
      const responseJson = JSON.parse(responseText);
      console.log('Response JSON:', JSON.stringify(responseJson, null, 2));
    } catch (e) {
      console.log('Response no es JSON válido');
    }
  } catch (error) {
    console.error('❌ Error en prueba final:', error.message);
  }
}

testWithValidToken();