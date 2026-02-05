"use client"

import { useState, useEffect } from "react"
import { SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Dashboard } from "@/components/dashboard/dashboard"
import CategoriasView from "@/components/categorias/categorias-view"
import ActivosView from "@/components/activos/activos-view"
import ClientesView from "@/components/clientes/clientes-view"
import AmortizacionesView from "@/components/amortizaciones/amortizaciones-view"
import ParametrosAnualesView from "@/components/parametros/parametros-anuales-view"
import { ReportesView } from "@/components/reportes/reportes-view"
import { Button } from "@/components/ui/button"
import { LogOut, User } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"

interface MainAppProps {
  user: { email: string; rol: string; fecha_creacion?: string } | null
  onLogout: () => void
}

export function MainApp({ user, onLogout }: MainAppProps) {
  const [activeView, setActiveView] = useState("dashboard")
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [modalForced, setModalForced] = useState(false)
  const [subscriptionStatus, setSubscriptionStatus] = useState<any>(null)

  // Verificar estado de suscripción
  useEffect(() => {
    const checkSubscriptionStatus = async () => {
      try {
        const response = await fetch('/api/subscription-status')
        const result = await response.json()
        
        if (result.success) {
          setSubscriptionStatus(result.data)
          
          // Mostrar modal solo si el usuario no puede usar la app
          if (!result.data.canUseApp) {
            setShowUpgradeModal(true)
          }
        }
      } catch (error) {
        console.error('Error verificando estado de suscripción:', error)
        
        // Fallback a la lógica anterior si falla la API
        if (user?.fecha_creacion) {
          const created = new Date(user.fecha_creacion)
          const now = new Date()
          const diffDays = Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24))
          if (diffDays >= 7) {
            setShowUpgradeModal(true)
          }
        }
      }
    }

    if (user) {
      checkSubscriptionStatus()
    }
  }, [user])

  // Interceptar acciones restringidas
  const handleRestrictedAction = () => {
    // Solo mostrar modal si el usuario NO puede usar la app
    if (subscriptionStatus && !subscriptionStatus.canUseApp) {
      setShowUpgradeModal(true)
      setModalForced(true)
    }
    // Si tiene suscripción activa, no hacer nada (permitir la acción)
  }

  const renderView = () => {
    // Ejemplo: interceptar acciones en cada vista
    switch (activeView) {
      case "dashboard":
        return <Dashboard onRestrictedAction={handleRestrictedAction} />
      case "categorias":
        return <CategoriasView onRestrictedAction={handleRestrictedAction} />
      case "activos":
        return <ActivosView onRestrictedAction={handleRestrictedAction} />
      case "clientes":
        return <ClientesView onRestrictedAction={handleRestrictedAction} />
      case "amortizaciones":
        return <AmortizacionesView onRestrictedAction={handleRestrictedAction} />
      case "parametros-anuales":
        return <ParametrosAnualesView onRestrictedAction={handleRestrictedAction} />
      case "reportes":
        return <ReportesView onRestrictedAction={handleRestrictedAction} />
      default:
        return <Dashboard onRestrictedAction={handleRestrictedAction} />
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar activeView={activeView} onViewChange={setActiveView} />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 hidden sm:block" />
            <span className="text-sm font-medium hidden md:block">{user?.email}</span>
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">{user?.rol}</span>
            <Button variant="ghost" size="sm" onClick={onLogout}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline ml-1">Salir</span>
            </Button>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-2 sm:p-4">{renderView()}</div>
        {/* Modal de upgrade */}
        <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {subscriptionStatus?.hasActiveSubscription ? 
                  "¡Suscripción Activa!" : 
                  "¡Tu prueba gratuita ha terminado!"
                }
                {process.env.NEXT_PUBLIC_MP_ENV === "sandbox" && (
                  <span className="ml-2 align-middle rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 border border-amber-300">
                    Sandbox
                  </span>
                )}
              </DialogTitle>
              <DialogDescription>
                {subscriptionStatus?.hasActiveSubscription ? (
                  <>
                    Tu suscripción está activa y funcionando correctamente.<br />
                    <span className="font-bold">Tienes acceso completo a todas las funciones de Deprelo.</span>
                    {subscriptionStatus.subscriptionInfo && (
                      <div className="mt-2 text-sm text-green-600">
                        Próximo cobro: {new Date(subscriptionStatus.subscriptionInfo.nextChargeAt).toLocaleDateString('es-ES')}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    Para seguir usando todas las funciones de Deprelo, actualiza tu cuenta.<br />
                    <span className="font-bold">Acceso ilimitado a reportes, activos y más.</span>
                    {subscriptionStatus?.trialDaysLeft > 0 && (
                      <div className="mt-2 text-sm text-orange-600">
                        Te quedan {subscriptionStatus.trialDaysLeft} días de prueba gratuita.
                      </div>
                    )}
                  </>
                )}
              </DialogDescription>
            </DialogHeader>
            {/* Solo mostrar logos de pago si NO tiene suscripción activa */}
            {!subscriptionStatus?.hasActiveSubscription && (
              <>
                <div className="mt-2 mb-3 flex flex-wrap items-center justify-center gap-4 rounded-md border bg-muted/40 p-3">
                  <img
                    src="https://sitepro.com.ar/web/wp-content/uploads/2022/08/Mercado-pago-1024x267.png"
                    alt="Mercado Pago"
                    className="h-8 object-contain border border-white rounded-md bg-white/90 p-1 shadow-sm"
                  />
                  <span className="h-6 w-px bg-border" />
                  <img
                    src="https://img.jsdelivr.com/github.com/SrBrahma/react-native-payment-icons/raw/main/svgsSrc/visa.svg"
                    alt="Visa"
                    className="h-7 object-contain"
                  />
                  <img
                    src="https://img.jsdelivr.com/github.com/SrBrahma/react-native-payment-icons/raw/main/svgsSrc/mastercard.svg"
                    alt="Mastercard"
                    className="h-7 object-contain"
                  />
                   <img
                    src="https://img.jsdelivr.com/github.com/SrBrahma/react-native-payment-icons/raw/main/svgsSrc/amex.svg"
                    alt="American Express"
                    className="h-8 object-contain"
                  />
                </div>
                <p className="text-center text-xs text-muted-foreground -mt-2 mb-2">
                  Pago procesado de forma segura por Mercado Pago.
                </p>
              </>
            )}
            <DialogFooter>
              {subscriptionStatus?.hasActiveSubscription ? (
                // Si tiene suscripción activa, solo mostrar botón de cerrar
                <Button onClick={() => setShowUpgradeModal(false)}>
                  ¡Entendido!
                </Button>
              ) : (
                // Si no tiene suscripción, mostrar opciones de upgrade
                <>
                  <Button onClick={() => setShowUpgradeModal(false)} disabled={modalForced}>
                    Cerrar
                  </Button>
                  <Button
                    variant="default"
                    onClick={() => (window.location.href = "/upgrade?env=" + (process.env.NEXT_PUBLIC_MP_ENV||""))}
                  >
                    Actualizar cuenta
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </SidebarInset>
    </SidebarProvider>
  )
}

