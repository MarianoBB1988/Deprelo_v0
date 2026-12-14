import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AUTH_COOKIE, verifySessionToken } from '@/lib/auth'
import { LoginForm } from '@/components/auth/login-form'

export default async function LoginPage() {
  const cookieStore = await cookies()
  const session = await verifySessionToken(cookieStore.get(AUTH_COOKIE)?.value)

  // Si el usuario ya está autenticado, redirigir al dashboard
  if (session) {
    redirect('/dashboard')
  }

  return <LoginForm />
}
