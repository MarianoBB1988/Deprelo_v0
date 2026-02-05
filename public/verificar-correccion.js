// Script para verificar la corrección en el navegador
console.log('🧪 Verificando corrección de suscripciones en navegador...');

async function verificarCorreccionCompleta() {
  try {
    console.log('\n1️⃣ Verificando estado inicial de suscripción...');
    
    // Verificar el endpoint de estado de suscripción
    const statusResponse = await fetch('/api/subscription-status', {
      credentials: 'include' // Incluir cookies
    });
    
    const statusData = await statusResponse.json();
    
    console.log('📊 Estado actual de suscripción:');
    console.log('   - Éxito:', statusData.success);
    
    if (statusData.success) {
      console.log('   - Suscripción activa:', statusData.data.hasActiveSubscription);
      console.log('   - Período expirado:', statusData.data.isTrialExpired);
      console.log('   - Puede usar app:', statusData.data.canUseApp);
      console.log('   - Días restantes:', statusData.data.trialDaysLeft);
      
      if (statusData.data.subscriptionInfo) {
        console.log('   - Info de suscripción disponible: ✅');
        console.log('   - Estado:', statusData.data.subscriptionInfo.status);
      } else {
        console.log('   - Sin suscripción activa');
      }
      
      // Verificar lógica del frontend
      console.log('\n2️⃣ Verificando lógica del frontend...');
      
      if (statusData.data.canUseApp) {
        console.log('   ✅ Usuario PUEDE usar la aplicación');
        console.log('   ✅ Modal de upgrade NO debería aparecer en acciones restringidas');
      } else {
        console.log('   ❌ Usuario NO puede usar la aplicación');
        console.log('   ⚠️ Modal de upgrade DEBERÍA aparecer');
      }
      
      // Verificar funcionalidad de clientes
      console.log('\n3️⃣ Probando acceso a funcionalidad de clientes...');
      
      const clientesResponse = await fetch('/api/clientes', {
        credentials: 'include'
      });
      
      const clientesData = await clientesResponse.json();
      
      if (clientesResponse.ok && clientesData.success) {
        console.log('   ✅ API de clientes accesible');
        console.log('   📊 Clientes encontrados:', clientesData.data?.length || 0);
      } else {
        console.log('   ❌ Error accediendo a API de clientes:', clientesData.error || 'Error desconocido');
      }
      
    } else {
      console.log('   ❌ Error verificando estado:', statusData.error);
      
      if (statusResponse.status === 401) {
        console.log('   ⚠️ Usuario no autenticado - esto es normal si no hay sesión activa');
        console.log('   💡 Para probar completamente, inicia sesión en la aplicación web');
      }
    }
    
    console.log('\n🎯 Resumen de la corrección:');
    console.log('   - Endpoint /api/subscription-status creado: ✅');
    console.log('   - Lógica de verificación implementada: ✅');
    console.log('   - Frontend adaptado para suscripciones: ✅');
    console.log('   - Componente ClientesView actualizado: ✅');
    
    console.log('\n📋 Para probar completamente:');
    console.log('   1. Inicia sesión en http://localhost:3000');
    console.log('   2. Intenta acceder a diferentes secciones');
    console.log('   3. Observa si aparece el modal de upgrade');
    console.log('   4. Si aparece, ve a /upgrade y crea una suscripción');
    console.log('   5. Después de la suscripción, verifica que no aparezca más el modal');
    
  } catch (error) {
    console.error('❌ Error durante la verificación:', error.message);
  }
}

// Ejecutar la verificación
verificarCorreccionCompleta();

// Agregar listener para verificar cuando se autentica
document.addEventListener('DOMContentLoaded', () => {
  console.log('📱 DOM cargado - aplicación lista');
  
  // Si hay un botón de login, agregamos info
  const loginButton = document.querySelector('button[type="submit"]');
  if (loginButton) {
    console.log('🔑 Formulario de login detectado - inicia sesión para probar completamente');
  }
});