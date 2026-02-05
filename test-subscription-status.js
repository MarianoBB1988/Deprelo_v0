// Test del endpoint de verificación de suscripción
console.log('🧪 Probando endpoint /api/subscription-status...');

fetch('http://localhost:3000/api/subscription-status')
.then(response => {
  console.log('\n📥 Status:', response.status);
  return response.text();
})
.then(text => {
  console.log('📄 Response Text:', text);
  
  try {
    const json = JSON.parse(text);
    console.log('📋 Parsed Response:');
    console.log('  - Éxito:', json.success);
    
    if (json.success) {
      console.log('  - Suscripción activa:', json.data.hasActiveSubscription);
      console.log('  - Período de prueba expirado:', json.data.isTrialExpired);
      console.log('  - Días de prueba restantes:', json.data.trialDaysLeft);
      console.log('  - Puede usar la app:', json.data.canUseApp);
      
      if (json.data.subscriptionInfo) {
        console.log('  - Info de suscripción:');
        console.log('    * ID:', json.data.subscriptionInfo.id);
        console.log('    * Estado:', json.data.subscriptionInfo.status);
        console.log('    * Próximo cobro:', json.data.subscriptionInfo.nextChargeAt);
      }
    } else {
      console.log('  - Error:', json.error);
    }
  } catch (e) {
    console.log('⚠️ Response no es JSON válido');
  }
})
.catch(error => {
  console.error('❌ Error:', error.message);
});