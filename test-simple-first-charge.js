// Test simplificado con datos conocidos válidos
console.log('🧪 Probando endpoint con datos mínimos válidos...');

const payload = {
  token: "test_token_12345678", // Este token fallará pero veremos la respuesta
  payment_method_id: "master",
  installments: 1,
  payer: {
    email: "test@example.com"
  }
};

console.log('📤 Payload:', JSON.stringify(payload, null, 2));

fetch('http://localhost:3000/api/subscriptions/first-charge', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(payload)
})
.then(response => {
  console.log('\n📥 Status:', response.status);
  return response.text();
})
.then(text => {
  console.log('📄 Response Text:', text);
  
  if (text === '{}') {
    console.log('❌ PROBLEMA CONFIRMADO: Respuesta vacía {}');
  } else {
    console.log('✅ Respuesta no vacía - el endpoint funciona');
    try {
      const json = JSON.parse(text);
      console.log('📋 JSON parseado:', JSON.stringify(json, null, 2));
    } catch (e) {
      console.log('⚠️ No es JSON válido');
    }
  }
})
.catch(error => {
  console.error('❌ Error:', error.message);
});