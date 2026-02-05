"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Plus, Edit, Trash2, Users, Loader2, Search } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Cliente {
  id: number
  nombre: string
  rut: string
  email: string
  telefono: string
  direccion?: string
  ciudad?: string
  region?: string
  pais?: string
  activo: boolean
  fecha_creacion: string
  fecha_actualizacion: string
}

interface ClientesViewProps {
  onRestrictedAction?: () => void;
}

const ClientesView: React.FC<ClientesViewProps> = ({ onRestrictedAction }) => {
  const { toast } = useToast()
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [formData, setFormData] = useState({
    nombre: "",
    rut: "",
    email: "",
    telefono: "",
    direccion: "",
    ciudad: "",
    region: "",
    pais: "",
  })

  // Cargar clientes desde la API
  const cargarClientes = async () => {
    try {
      setLoading(true)
      console.log('🔄 Iniciando carga de clientes...')
      
      const response = await fetch('/api/clientes')
      console.log('📡 Response status:', response.status)
      
      if (!response.ok) {
        console.error('❌ Response not ok:', response.status, response.statusText)
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      const result = await response.json()
      console.log('📋 API Result:', result)
      
      if (result.success) {
        console.log('✅ Clientes cargados correctamente:', result.data.length)
        setClientes(result.data)
      } else {
        console.error('❌ API returned error:', result)
        toast({
          title: "Error",
          description: result.error || "No se pudieron cargar los clientes",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('💥 Error cargando clientes:', error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error de conexión con el servidor",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Cargar clientes al montar el componente
  useEffect(() => {
    cargarClientes()
  }, [])

  // Manejar envío del formulario
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const datos = {
        nombre: formData.nombre,
        rut: formData.rut,
        email: formData.email,
        telefono: formData.telefono,
        direccion: formData.direccion || undefined,
        ciudad: formData.ciudad || undefined,
        region: formData.region || undefined,
        pais: formData.pais || undefined,
      }

      if (editingCliente) {
        // Actualizar cliente existente
        const response = await fetch(`/api/clientes/${editingCliente.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(datos),
        })

        const result = await response.json()

        if (result.success) {
          toast({
            title: "Cliente actualizado",
            description: "El cliente se ha actualizado correctamente.",
          })
          await cargarClientes()
        } else {
          toast({
            title: "Error",
            description: result.error || "No se pudo actualizar el cliente",
            variant: "destructive",
          })
        }
      } else {
        // Crear nuevo cliente
        const response = await fetch('/api/clientes', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(datos),
        })

        const result = await response.json()

        if (result.success) {
          toast({
            title: "Cliente creado",
            description: "El nuevo cliente se ha creado correctamente.",
          })
          await cargarClientes()
        } else {
          toast({
            title: "Error",
            description: result.error || "No se pudo crear el cliente",
            variant: "destructive",
          })
        }
      }

      setIsDialogOpen(false)
      setEditingCliente(null)
      resetForm()
    } catch (error) {
      console.error('Error enviando formulario:', error)
      toast({
        title: "Error",
        description: "Error de conexión con el servidor",
        variant: "destructive",
      })
    }
  }

  const handleEdit = (cliente: Cliente) => {
    setEditingCliente(cliente)
    setFormData({
      nombre: cliente.nombre,
      rut: cliente.rut,
      email: cliente.email,
      telefono: cliente.telefono,
      direccion: cliente.direccion || "",
      ciudad: cliente.ciudad || "",
      region: cliente.region || "",
      pais: cliente.pais || "",
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`/api/clientes/${id}`, {
        method: 'DELETE',
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Cliente eliminado",
          description: "El cliente se ha eliminado correctamente.",
        })
        await cargarClientes()
      } else {
        toast({
          title: "Error",
          description: result.error || "No se pudo eliminar el cliente",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error eliminando cliente:', error)
      toast({
        title: "Error",
        description: "Error de conexión con el servidor",
        variant: "destructive",
      })
    }
  }

  const resetForm = () => {
    setFormData({
      nombre: "",
      rut: "",
      email: "",
      telefono: "",
      direccion: "",
      ciudad: "",
      region: "",
      pais: "",
    })
    setEditingCliente(null)
  }

  // Filtrar clientes basado en el término de búsqueda
  const clientesFiltrados = clientes.filter(cliente => 
    cliente.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cliente.rut.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cliente.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cliente.telefono.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (cliente.ciudad && cliente.ciudad.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (cliente.region && cliente.region.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 p-4">
        <div className="flex flex-col items-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="text-sm sm:text-base">Cargando clientes...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6 p-4 sm:p-6">
      <div className="flex flex-col space-y-4 sm:flex-row sm:justify-between sm:items-center sm:space-y-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Gestión de Clientes</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Administra la información de tus clientes</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open)
          if (!open) resetForm()
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Nuevo Cliente
            </Button>
          </DialogTrigger>
          <DialogContent className="mx-4 sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingCliente ? "Editar Cliente" : "Nuevo Cliente"}</DialogTitle>
              <DialogDescription>Ingresa la información del cliente</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nombre">Nombre</Label>
                    <Input
                      id="nombre"
                      value={formData.nombre}
                      onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                      placeholder="Nombre completo"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rut">RUT</Label>
                    <Input
                      id="rut"
                      value={formData.rut}
                      onChange={(e) => setFormData({ ...formData, rut: e.target.value })}
                      placeholder="12.345.678-9"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="correo@ejemplo.com"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="telefono">Teléfono</Label>
                    <Input
                      id="telefono"
                      value={formData.telefono}
                      onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                      placeholder="+56 9 1234 5678"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="direccion">Dirección</Label>
                  <Input
                    id="direccion"
                    value={formData.direccion}
                    onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                    placeholder="Dirección completa"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ciudad">Ciudad</Label>
                    <Input
                      id="ciudad"
                      value={formData.ciudad}
                      onChange={(e) => setFormData({ ...formData, ciudad: e.target.value })}
                      placeholder="Ciudad"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="region">Región</Label>
                    <Input
                      id="region"
                      value={formData.region}
                      onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                      placeholder="Región"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pais">País</Label>
                    <Input
                      id="pais"
                      value={formData.pais}
                      onChange={(e) => setFormData({ ...formData, pais: e.target.value })}
                      placeholder="País"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingCliente ? "Actualizar" : "Crear"} Cliente
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Barra de búsqueda */}
      <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:space-y-0 sm:space-x-4">
        <div className="relative flex-1 max-w-full sm:max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar clientes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 w-full"
          />
        </div>
        <div className="flex items-center justify-between sm:justify-start space-x-2">
          {searchTerm && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setSearchTerm("")}
            >
              Limpiar
            </Button>
          )}
          <div className="text-sm text-muted-foreground whitespace-nowrap">
            {clientesFiltrados.length} de {clientes.length} cliente{clientes.length !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">Clientes Registrados</CardTitle>
          <CardDescription className="text-sm">Lista de todos los clientes en el sistema</CardDescription>
        </CardHeader>
        <CardContent className="p-0 sm:p-6">
          <div className="overflow-x-auto">
            <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[150px]">Nombre</TableHead>
                <TableHead className="min-w-[120px]">RUT</TableHead>
                <TableHead className="min-w-[180px] hidden sm:table-cell">Email</TableHead>
                <TableHead className="min-w-[120px] hidden md:table-cell">Teléfono</TableHead>
                <TableHead className="min-w-[100px] hidden lg:table-cell">Ciudad</TableHead>
                <TableHead className="min-w-[80px]">Estado</TableHead>
                <TableHead className="text-right min-w-[100px]">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientesFiltrados.length > 0 ? (
                clientesFiltrados.map((cliente) => (
                  <TableRow key={cliente.id}>
                    <TableCell className="font-medium">
                      <div>
                        <div className="font-medium">{cliente.nombre}</div>
                        <div className="text-sm text-muted-foreground sm:hidden">
                          {cliente.email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div>{cliente.rut}</div>
                        <div className="text-sm text-muted-foreground md:hidden">
                          {cliente.telefono}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{cliente.email}</TableCell>
                    <TableCell className="hidden md:table-cell">{cliente.telefono}</TableCell>
                    <TableCell className="hidden lg:table-cell">{cliente.ciudad || "N/A"}</TableCell>
                    <TableCell>
                      <Badge variant={cliente.activo ? "default" : "secondary"} className="text-xs">
                        {cliente.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1 sm:gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEdit(cliente)}>
                          <Edit className="h-4 w-4" />
                          <span className="sr-only">Editar</span>
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDelete(cliente.id)}>
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Eliminar</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    <div className="flex flex-col items-center justify-center space-y-2 text-muted-foreground">
                      <Search className="h-8 w-8" />
                      <div>
                        {searchTerm 
                          ? `No se encontraron clientes que coincidan con "${searchTerm}"`
                          : "No hay clientes registrados"
                        }
                      </div>
                      {searchTerm && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => setSearchTerm("")}
                          className="mt-2"
                        >
                          Limpiar búsqueda
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default ClientesView