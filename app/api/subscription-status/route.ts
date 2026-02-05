import { NextRequest, NextResponse } from "next/server";
import { getUserIdFromRequest } from "@/lib/auth-middleware";
import mysql from "mysql2/promise";

export async function GET(request: NextRequest) {
  try {
    // Obtener usuario autenticado
    const userId = await getUserIdFromRequest(request);
    
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'No autorizado' },
        { status: 401 }
      );
    }

    // Conectar a la base de datos
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    try {
      // Verificar si el usuario tiene suscripción activa
      const [subscriptions]: any = await connection.execute(
        `SELECT id, status, next_charge_at, created_at, last_payment_id 
         FROM subscriptions 
         WHERE user_id = ? AND status = 'active'
         ORDER BY created_at DESC 
         LIMIT 1`,
        [userId]
      );

      const hasActiveSubscription = subscriptions.length > 0;
      
      // Obtener información del usuario para calcular días de prueba
      const [users]: any = await connection.execute(
        'SELECT fecha_creacion FROM usuarios WHERE id = ?',
        [userId]
      );

      const user = users[0];
      let trialDaysLeft = 0;
      let isTrialExpired = false;

      if (user?.fecha_creacion) {
        const created = new Date(user.fecha_creacion);
        const now = new Date();
        const diffDays = Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
        trialDaysLeft = Math.max(0, 7 - diffDays);
        isTrialExpired = diffDays >= 7;
      }

      // El usuario puede usar la aplicación si:
      // 1. Tiene suscripción activa, O
      // 2. Está dentro del período de prueba (menos de 7 días)
      const canUseApp = hasActiveSubscription || !isTrialExpired;

      return NextResponse.json({
        success: true,
        data: {
          hasActiveSubscription,
          isTrialExpired,
          trialDaysLeft,
          canUseApp,
          subscriptionInfo: hasActiveSubscription ? {
            id: subscriptions[0].id,
            status: subscriptions[0].status,
            nextChargeAt: subscriptions[0].next_charge_at,
            createdAt: subscriptions[0].created_at,
            lastPaymentId: subscriptions[0].last_payment_id
          } : null
        }
      });

    } finally {
      await connection.end();
    }

  } catch (error) {
    console.error('Error verificando estado de suscripción:', error);
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}