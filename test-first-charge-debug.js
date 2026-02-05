async function testFirstChargeEndpoint() {
  try {
    console.log('🧪 Probando endpoint /api/subscriptions/first-charge...');
    
    const payload = {
      token: "test_token_12345678",
      payment_method_id: "master",
      installments: 1,
      issuer_id: null,
      transaction_amount: 1000,
      payer: {
        email: "test@example.com",
        identification: {
          type: "CI",
          number: "12345672"
        }
      }
    };

    console.log('📤 Enviando payload:', JSON.stringify(payload, null, 2));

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

    console.log('\n📥 Respuesta:');
    console.log('Status:', response.status);
    console.log('Status Text:', response.statusText);
    
    const responseText = await response.text();
    console.log('Response Text:', responseText);
    
    try {
      const responseJson = JSON.parse(responseText);
      console.log('Response JSON:', JSON.stringify(responseJson, null, 2));
    } catch (e) {
      console.log('Response no es JSON válido');
    }

  } catch (error) {
    console.error('❌ Error en la prueba:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else if (error.request) {
      console.error('Sin respuesta del servidor');
    } else {
      console.error('Error de configuración:', error.message);
    }
  }
}

testFirstChargeEndpoint();