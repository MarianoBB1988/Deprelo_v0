import { LoginForm } from '@/components/auth/login-form'

// Si ya hay sesión, el middleware redirige a /dashboard antes de llegar acá
export default function LoginPage() {
  return <LoginForm />
}
