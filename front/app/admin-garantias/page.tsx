'use client'

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import {
  AlertCircle, ArrowLeft, ChevronLeft, ChevronRight, Eye, EyeOff, Loader2, LogOut,
  RefreshCw, Search, ShieldCheck, X,
} from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"
import { ROUTES } from "@/lib/routes.config"
import {
  API_GESTION, ESTADOS, ESTADO_ESTILO, EstadoBadge, EstadoGarantia, Garantia, GarantiaDetalle,
  formatearFechaHora, mensajeError, vehiculo,
} from "@/components/garantia-detalle"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"

// ================================================================
// Sesión del administrador (sessionStorage: se borra al cerrar la app)
// ================================================================
interface AdminSesion {
  token: string
  nombre: string
}

const CLAVE_SESION = 'admin_cm_login'
const POR_PAGINA = 50

const leerSesion = (): AdminSesion | null => {
  try {
    const raw = sessionStorage.getItem(CLAVE_SESION)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
const guardarSesion = (s: AdminSesion) => sessionStorage.setItem(CLAVE_SESION, JSON.stringify(s))
const borrarSesion = () => sessionStorage.removeItem(CLAVE_SESION)

// ================================================================
// Login
// ================================================================
function AdminLogin({ onLogin }: { onLogin: (s: AdminSesion) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!username.trim() || !password) {
      setError('Ingrese usuario y clave')
      return
    }
    setLoading(true)
    try {
      const r = await fetch(`${API_GESTION}/garantias/admin_login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })
      const json = await r.json().catch(() => null)
      if (!r.ok) {
        setError(mensajeError(json, r.status))
        return
      }
      const sesion = { token: json.token, nombre: json.usuario?.nombre ?? username }
      guardarSesion(sesion)
      onLogin(sesion)
    } catch {
      setError('Error al conectar con el servidor')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="fixed right-6 top-6"><ThemeToggle /></div>
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-10 shadow-lg">
        <div className="mb-2 flex items-center justify-center gap-3">
          <img src="/logocm250.png" alt="Centro Motos" className="h-12 w-12 rounded" />
          <h1 className="text-2xl font-semibold text-foreground">Centro Motos</h1>
        </div>
        <p className="mb-6 text-center text-xs text-muted-foreground">Panel de administración de garantías</p>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-foreground">Usuario</label>
            <input
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(null) }}
              autoComplete="username"
              autoFocus
              disabled={loading}
              className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-foreground">Clave</label>
            <div className="relative mt-1">
              <input
                type={mostrar ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null) }}
                autoComplete="current-password"
                disabled={loading}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 pr-10 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setMostrar(!mostrar)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {mostrar ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-50"
          >
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Validando...</> : 'Ingresar'}
          </button>
        </form>

        <Link href={ROUTES.HOME} className="mt-6 flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3 w-3" />
          Volver al ingreso de revendedores
        </Link>
      </div>
    </main>
  )
}

// ================================================================
// Panel
// ================================================================
export default function AdminGarantiasPage() {
  const [mounted, setMounted] = useState(false)
  const [sesion, setSesion] = useState<AdminSesion | null>(null)

  const [garantias, setGarantias] = useState<Garantia[]>([])
  const [total, setTotal] = useState(0)
  const [pagina, setPagina] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [revendedores, setRevendedores] = useState<{ rev_codi: number; rev_nomb: string }[]>([])
  const [filtroEstado, setFiltroEstado] = useState<EstadoGarantia | ''>('PEN')
  const [filtroRevendedor, setFiltroRevendedor] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [busquedaAplicada, setBusquedaAplicada] = useState('')

  const [detalle, setDetalle] = useState<Garantia | null>(null)
  const [nuevoEstado, setNuevoEstado] = useState<EstadoGarantia>('PEN')
  const [guardando, setGuardando] = useState(false)
  const [errorEstado, setErrorEstado] = useState<string | null>(null)
  const [confirmarEstado, setConfirmarEstado] = useState(false)
  const [selectAbierto, setSelectAbierto] = useState(false)

  const cerrarSesion = useCallback(() => {
    borrarSesion()
    setSesion(null)
    setGarantias([])
  }, [])

  useEffect(() => {
    setSesion(leerSesion())
    setMounted(true)
  }, [])

  // Revendedores para el filtro
  useEffect(() => {
    if (!sesion) return
    fetch(`${API_GESTION}/revendedores/`)
      .then(r => r.json())
      .then(data => {
        const lista = Array.isArray(data) ? data : data.results ?? []
        setRevendedores(
          lista
            .map((r: any) => ({ rev_codi: r.rev_codi, rev_nomb: r.rev_nomb }))
            .sort((a: any, b: any) => a.rev_nomb.localeCompare(b.rev_nomb))
        )
      })
      .catch(() => setRevendedores([]))
  }, [sesion])

  const cargar = useCallback(async () => {
    if (!sesion) return
    setLoading(true)
    setError(null)
    const params = new URLSearchParams({
      page: String(pagina),
      page_size: String(POR_PAGINA),
      ordering: '-gar_fcre',
    })
    if (filtroEstado) params.set('gar_esta', filtroEstado)
    if (filtroRevendedor) params.set('rev_codi', filtroRevendedor)
    if (busquedaAplicada) params.set('search', busquedaAplicada)
    try {
      const r = await fetch(`${API_GESTION}/garantias/?${params}`, {
        headers: { Authorization: `Token ${sesion.token}` },
      })
      if (r.status === 401) {
        cerrarSesion()
        return
      }
      if (!r.ok) throw new Error(`Error ${r.status}`)
      const data = await r.json()
      setGarantias(Array.isArray(data) ? data : data.results ?? [])
      setTotal(Array.isArray(data) ? data.length : data.count ?? 0)
    } catch (err) {
      setError('No se pudieron cargar los pedidos de garantía: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setLoading(false)
    }
  }, [sesion, pagina, filtroEstado, filtroRevendedor, busquedaAplicada, cerrarSesion])

  useEffect(() => { cargar() }, [cargar])

  // Cerrar el detalle con Escape
  useEffect(() => {
    // Con la confirmación o el desplegable abiertos, Escape solo cierra eso
    if (!detalle || confirmarEstado || selectAbierto) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDetalle(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [detalle, confirmarEstado, selectAbierto])

  const aplicarBusqueda = () => {
    const valor = busqueda.trim()
    if (valor === busquedaAplicada) return
    setBusquedaAplicada(valor)
    setPagina(1)
  }

  const abrirDetalle = (g: Garantia) => {
    setDetalle(g)
    setNuevoEstado(g.gar_esta)
    setErrorEstado(null)
  }

  const guardarEstado = async () => {
    setConfirmarEstado(false)
    if (!sesion || !detalle) return
    setGuardando(true)
    setErrorEstado(null)
    try {
      const r = await fetch(`${API_GESTION}/garantias/${detalle.gar_codi}/cambiar_estado/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${sesion.token}` },
        body: JSON.stringify({ gar_esta: nuevoEstado }),
      })
      const json = await r.json().catch(() => null)
      if (r.status === 401) {
        cerrarSesion()
        return
      }
      if (!r.ok) {
        setErrorEstado(mensajeError(json, r.status))
        return
      }
      const actualizada = json as Garantia
      setDetalle(actualizada)
      // Si el nuevo estado ya no coincide con el filtro, la fila sale de la lista
      setGarantias(prev =>
        filtroEstado && actualizada.gar_esta !== filtroEstado
          ? prev.filter(g => g.gar_codi !== actualizada.gar_codi)
          : prev.map(g => (g.gar_codi === actualizada.gar_codi ? actualizada : g))
      )
    } catch {
      setErrorEstado('Error al conectar con el servidor')
    } finally {
      setGuardando(false)
    }
  }

  if (!mounted) return null
  if (!sesion) return <AdminLogin onLogin={setSesion} />

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA))

  return (
    <main className="min-h-screen bg-background px-4 md:px-8 py-8">
      <div className="mx-auto w-full max-w-[1800px]">
        {/* Encabezado */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card/90 px-4 py-3">
          <div className="flex items-center gap-3">
            <img src="/logocm250.png" alt="Centro Motos" className="h-9 w-9 rounded" />
            <div>
              <p className="text-sm font-semibold text-foreground">Centro Motos · Administración</p>
              <p className="text-xs text-muted-foreground">Usuario: {sesion.nombre}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={cerrarSesion}
              className="inline-flex items-center gap-1.5 h-9 rounded-lg bg-secondary px-3 text-xs font-semibold text-secondary-foreground hover:bg-secondary/80"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card/90 p-4 md:p-6 backdrop-blur-sm">
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-primary" />
              <div>
                <h1 className="text-xl md:text-2xl font-semibold text-foreground">Pedidos de Garantía</h1>
                <p className="text-xs md:text-sm text-muted-foreground">Todos los revendedores · {total} pedido{total === 1 ? '' : 's'}</p>
              </div>
            </div>
            <button
              onClick={cargar}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 h-9 rounded-lg bg-secondary px-4 text-xs font-semibold text-secondary-foreground transition-all hover:bg-secondary/80 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </button>
          </div>

          {/* Filtros */}
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-1.5">
              {[{ value: '' as const, label: 'Todos' }, ...ESTADOS].map(e => (
                <button
                  key={e.value || 'todos'}
                  onClick={() => { setFiltroEstado(e.value); setPagina(1) }}
                  className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
                    filtroEstado === e.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                  }`}
                >
                  {e.label}
                </button>
              ))}
            </div>
            <select
              value={filtroRevendedor}
              onChange={(e) => { setFiltroRevendedor(e.target.value); setPagina(1) }}
              className="h-9 rounded-lg border border-input bg-background px-3 text-xs text-foreground lg:w-64"
            >
              <option value="">Todos los revendedores</option>
              {revendedores.map(r => <option key={r.rev_codi} value={r.rev_codi}>{r.rev_nomb}</option>)}
            </select>
            <form
              onSubmit={(e) => { e.preventDefault(); aplicarBusqueda() }}
              className="relative flex-1"
            >
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onBlur={aplicarBusqueda}
                placeholder="Buscar comprador, DNI, chasis, motor, concesionario..."
                className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </form>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {loading && garantias.length === 0 ? (
            <div className="py-12 text-center">
              <RefreshCw className="mx-auto mb-2 h-8 w-8 animate-spin text-primary" />
              <p className="text-muted-foreground">Cargando pedidos de garantía...</p>
            </div>
          ) : garantias.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">No hay pedidos de garantía con estos filtros</div>
          ) : (
            <div className="-mx-4 overflow-x-auto md:mx-0">
              <table className="w-full text-xs md:text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-3 py-3 text-left font-semibold text-foreground">N°</th>
                    <th className="px-3 py-3 text-left font-semibold text-foreground">Revendedor</th>
                    <th className="px-3 py-3 text-left font-semibold text-foreground">Cargado</th>
                    <th className="px-3 py-3 text-left font-semibold text-foreground">Editado</th>
                    <th className="px-3 py-3 text-left font-semibold text-foreground">Comprador</th>
                    <th className="px-3 py-3 text-left font-semibold text-foreground">Vehículo</th>
                    <th className="px-3 py-3 text-left font-semibold text-foreground">Pieza con falla</th>
                    <th className="px-3 py-3 text-center font-semibold text-foreground">Estado</th>
                    <th className="px-3 py-3 text-left font-semibold text-foreground">Procesado</th>
                    <th className="px-3 py-3 text-center font-semibold text-foreground">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {garantias.map(g => (
                    <tr key={g.gar_codi} className="border-b border-border/50 transition-colors hover:bg-muted/30">
                      <td className="px-3 py-3 font-mono text-xs">{g.gar_codi}</td>
                      <td className="px-3 py-3 text-xs font-medium">{g.rev_nomb || '-'}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs">{formatearFechaHora(g.gar_fcre)}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                        {g.gar_fedi ? formatearFechaHora(g.gar_fedi) : '-'}
                      </td>
                      <td className="px-3 py-3 text-xs">{g.gar_nomb}</td>
                      <td className="px-3 py-3 text-xs">{vehiculo(g)}</td>
                      <td className="max-w-[320px] truncate px-3 py-3 text-xs" title={g.gar_piez}>{g.gar_piez || '-'}</td>
                      <td className="px-3 py-3 text-center"><EstadoBadge g={g} /></td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                        {g.gar_fmod ? (
                          <>
                            {formatearFechaHora(g.gar_fmod)}
                            {g.gar_umod_nomb && <span className="block text-[11px]">{g.gar_umod_nomb}</span>}
                          </>
                        ) : '-'}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          onClick={() => abrirDetalle(g)}
                          className="inline-flex h-8 items-center gap-1 rounded bg-primary/15 px-3 text-xs font-medium text-primary transition-all hover:bg-primary/25"
                        >
                          <Eye className="h-3 w-3" />
                          Gestionar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPaginas > 1 && (
            <div className="mt-4 flex items-center justify-end gap-2 text-xs">
              <button
                onClick={() => setPagina(p => Math.max(1, p - 1))}
                disabled={pagina <= 1 || loading}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-secondary px-3 font-semibold text-secondary-foreground disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Anterior
              </button>
              <span className="text-muted-foreground">Página {pagina} de {totalPaginas}</span>
              <button
                onClick={() => setPagina(p => Math.min(totalPaginas, p + 1))}
                disabled={pagina >= totalPaginas || loading}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-secondary px-3 font-semibold text-secondary-foreground disabled:opacity-50"
              >
                Siguiente <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Detalle + cambio de estado */}
      {detalle && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 md:p-8" onClick={() => setDetalle(null)}>
          <div className="w-full max-w-5xl rounded-xl border border-border bg-card shadow-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 md:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <h2 className="truncate text-lg font-semibold">Pedido de Garantía N° {detalle.gar_codi}</h2>
                <EstadoBadge g={detalle} />
              </div>
              <button onClick={() => setDetalle(null)} className="rounded-lg p-1 hover:bg-accent" title="Cerrar">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Cambiar estado */}
            <div className="mx-4 mt-4 rounded-lg border border-primary/40 bg-primary/5 px-4 py-3 md:mx-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground">Estado del pedido</p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Select
                  value={nuevoEstado}
                  onValueChange={(v) => setNuevoEstado(v as EstadoGarantia)}
                  onOpenChange={setSelectAbierto}
                  disabled={guardando}
                >
                  <SelectTrigger className="h-10 w-full bg-background sm:w-64">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ESTADOS.map(e => (
                      <SelectItem key={e.value} value={e.value} className="py-2">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${ESTADO_ESTILO[e.value]}`}>
                          {e.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  onClick={() => setConfirmarEstado(true)}
                  disabled={guardando || nuevoEstado === detalle.gar_esta}
                  className="inline-flex h-8 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 sm:ml-auto"
                >
                  {guardando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Confirmar pedido
                </button>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Mientras esté en <b>Pendiente</b> el revendedor puede editar su pedido. Con cualquier otro estado queda bloqueado para el revendedor.
              </p>
              {errorEstado && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{errorEstado}</p>}
            </div>

            <div className="p-4 md:p-6">
              <GarantiaDetalle g={detalle} />
            </div>
          </div>
        </div>
      )}

      {/* Confirmación del cambio de estado */}
      <AlertDialog open={confirmarEstado && !!detalle} onOpenChange={setConfirmarEstado}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmar cambio de estado?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  ¿Está seguro que desea pasar el pedido de garantía N° {detalle?.gar_codi}
                  {detalle?.rev_nomb ? ` de ${detalle.rev_nomb}` : ''}?
                </p>
                {detalle?.gar_esta === 'PEN' && nuevoEstado !== 'PEN' && (
                  <p>El revendedor ya no podrá editar ni eliminar este pedido.</p>
                )}
                {detalle && detalle.gar_esta !== 'PEN' && nuevoEstado === 'PEN' && (
                  <p>Al volver a Pendiente, el revendedor podrá editar o eliminar el pedido otra vez.</p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={guardarEstado}>Aceptar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
