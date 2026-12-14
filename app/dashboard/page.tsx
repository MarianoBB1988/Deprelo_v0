import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth'
import { DashboardWrapper } from './dashboard-wrapper'

export default async function DashboardPage() {
  const user = await getSessionUser()

  if (!user) {
    // Sin sesión, o con sesión pero el perfil está desactivado: cerrar sesión y volver al login
    redirect('/auth/signout?error=inactivo')
  }

  return (
    <DashboardWrapper
      user={{ id: user.userId, email: user.email, nombre: user.nombre, rol: user.rol }}
    />
  )
}
