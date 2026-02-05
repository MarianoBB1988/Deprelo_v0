const jwt = require('jsonwebtoken');

const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJhZG1pbkBkZXByZWxvLmNvbSIsInJvbCI6ImFkbWluIiwibm9tYnJlIjoiQWRtaW4iLCJhcGVsbGlkbyI6IlNpc3RlbWEiLCJpYXQiOjE3NTgzMDc1MjUsImV4cCI6MTc2MDg5OTUyNX0.95LtuGeSxSyEVJqcDuGV9fdB1YFhH080pU8PKnsNAmE';
const secret = 'tu-clave-jwt-ultra-segura-de-al-menos-32-caracteres-muy-larga-y-compleja-2024';

try {
  // Decodificar sin verificar
  const decodedUnverified = jwt.decode(token);
  console.log('Token decodificado (sin verificar):', JSON.stringify(decodedUnverified, null, 2));
  
  // Verificar con la clave correcta
  const verified = jwt.verify(token, secret);
  console.log('Token verificado exitosamente:', JSON.stringify(verified, null, 2));
} catch (error) {
  console.error('Error verificando token:', error.message);
}