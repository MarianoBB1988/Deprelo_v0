"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Building2, Loader2, AlertCircle, Eye, EyeOff } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showGoogleEmailDialog, setShowGoogleEmailDialog] = useState(false)
  const [googleEmail, setGoogleEmail] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const endpoint = '/api/auth/login'
      const body = { email, password }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      })

      const data = await response.json()
      console.log('[LOGIN RESPONSE]', data)

      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Credenciales inválidas')
      }

      // Login OK, redirigir al dashboard
      window.location.href = '/dashboard'
    } catch (error: any) {
      setError(error.message || 'Error inesperado')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setShowGoogleEmailDialog(true)
  }

  const handleGoogleEmailSubmit = async () => {
    if (!googleEmail) {
      setError('Por favor ingresa tu email de Gmail')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(googleEmail)) {
      setError('Por favor ingresa un email válido')
      return
    }

    setShowGoogleEmailDialog(false)
    setIsLoading(true)
    setError("")

    try {
      const mockGoogleData = {
        email: googleEmail,
        name: googleEmail.split('@')[0],
        given_name: googleEmail.split('@')[0],
        family_name: "Usuario",
        picture: "https://via.placeholder.com/150"
      }

      const response = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: 'mock-google-token', mockData: mockGoogleData }),
      })

      const data = await response.json()
      console.log('[GOOGLE LOGIN RESPONSE]', data)

      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Error en la autenticación con Google')
      }

      window.location.href = '/dashboard'
    } catch (error: any) {
      setError(error.message || 'Error inesperado')
    } finally {
      setIsLoading(false)
      setGoogleEmail("")
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Deprelo</CardTitle>
          <CardDescription>
            Ingresa tus credenciales para acceder al sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert className="mb-4" variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="usuario@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4 text-gray-500" /> : <Eye className="h-4 w-4 text-gray-500" />}
                </Button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Iniciando sesión...
                </>
              ) : (
                <>
                  <Building2 className="mr-2 h-4 w-4" />
                  Iniciar Sesión
                </>
              )}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogleLogin}
              disabled={isLoading}
            >
              Iniciar sesión con Google
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Modal para Google email simulado */}
      <Dialog open={showGoogleEmailDialog} onOpenChange={setShowGoogleEmailDialog}>
        <DialogContent className="mx-4 sm:mx-0 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ingresa con Google</DialogTitle>
            <DialogDescription>
              Para simular el login con Google, ingresa tu email de Gmail.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="google-email">Tu email de Gmail</Label>
              <Input
                id="google-email"
                type="email"
                placeholder="tu.email@gmail.com"
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleGoogleEmailSubmit() }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowGoogleEmailDialog(false); setGoogleEmail(""); setError("") }}>
              Cancelar
            </Button>
            <Button onClick={handleGoogleEmailSubmit} disabled={!googleEmail || isLoading}>
              {isLoading ? "Autenticando..." : "Continuar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
