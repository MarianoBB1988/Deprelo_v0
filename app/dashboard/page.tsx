import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AUTH_COOKIE, verifySessionToken } from '@/lib/auth'
import { DashboardWrapper } from './dashboard-wrapper'

export default async function DashboardPage() {
  const cookieStore = await cookies()
  const session = await verifySessionToken(cookieStore.get(AUTH_COOKIE)?.value)

  if (!session) {
    redirect('/login')
  }

  return (
    <DashboardWrapper
      user={{ id: session.userId, email: session.email, nombre: session.nombre ?? '', rol: session.rol }}
    />
  )
}
