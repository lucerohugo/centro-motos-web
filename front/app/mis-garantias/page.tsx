'use client'

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, RefreshCw, Eye, X, Plus, CheckCircle2, Pencil, Lock, Trash2, Loader2 } from "lucide-react"
import { AppHeader } from "@/components/app-header"
import { ROUTES } from "@/lib/routes.config"
import { leerLoginRevendedor } from "../login-form"
import {
  API_GESTION, EstadoBadge, Garantia, GarantiaDetalle, formatearFechaHora, mensajeError, vehiculo,
} from "@/components/garantia-detalle"

export default function MisGarantiasPage() {
  const [revendedor, setRevendedor] = useState<{ id: number; nombre: string } | null>(null)
  const [mounted, setMounted] = useState(false)
  const [garantias, setGarantias] = useState<Garantia[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [detalle, setDetalle] = useState<Garantia | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [borrando, setBorrando] = useState<number | null>(null)

  useEffect(() => {
    const rev = leerLoginRevendedor()
    if (rev) setRevendedor({ id: rev.id, nombre: rev.nombre })

    // Aviso al volver del formulario (?enviado=N° o ?editado=N°). Se limpia la
    // URL para que el aviso no reaparezca al recargar la página.
    const params = new URLSearchParams(window.location.search)
    const enviado = params.get('enviado')
    const editado = params.get('editado')
    if (enviado) setAviso(`Pedido de garantía N° ${enviado} enviado correctamente.`)
    if (editado) setAviso(`Pedido de garantía N° ${editado} modificado correctamente.`)
    if (enviado || editado) window.history.replaceState(null, '', window.location.pathname)
    setMounted(true)
  }, [])

  const cargar = useCallback(async () => {
    if (!revendedor) return
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`${API_GESTION}/garantias/?rev_codi=${revendedor.id}&page_size=100`)
      if (!response.ok) throw new Error(`Error ${response.status}`)
      const data = await response.json()
      setGarantias(Array.isArray(data) ? data : data.results ?? [])
    } catch (err) {
      setError('No se pudieron cargar los pedidos de garantía: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setLoading(false)
    }
  }, [revendedor])

  useEffect(() => { cargar() }, [cargar])

  // El aviso se oculta solo a los 6 segundos
  useEffect(() => {
    if (!aviso) return
    const timer = setTimeout(() => setAviso(null), 6000)
    return () => clearTimeout(timer)
  }, [aviso])

  // Cerrar el detalle con Escape
  useEffect(() => {
    if (!detalle) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDetalle(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [detalle])

  if (!mounted) return null

  const linkEditar = (g: Garantia) => `${ROUTES.PEDIDO_GARANTIA}?editar=${g.gar_codi}`

  const borrar = async (g: Garantia) => {
    if (!revendedor) return
    if (!window.confirm(`¿Eliminar el pedido de garantía N° ${g.gar_codi}? Esta acción no se puede deshacer.`)) return
    setBorrando(g.gar_codi)
    setError(null)
    try {
      const r = await fetch(`${API_GESTION}/garantias/${g.gar_codi}/?rev_codi=${revendedor.id}`, { method: 'DELETE' })
      if (!r.ok) {
        const json = await r.json().catch(() => null)
        setError(`No se pudo eliminar el pedido N° ${g.gar_codi}. ${mensajeError(json, r.status)}`)
        cargar() // por si Centro Motos lo procesó mientras tanto
        return
      }
      setGarantias(prev => prev.filter(x => x.gar_codi !== g.gar_codi))
      setDetalle(null)
      setAviso(`Pedido de garantía N° ${g.gar_codi} eliminado.`)
    } catch {
      setError('Error al conectar con el servidor')
    } finally {
      setBorrando(null)
    }
  }

  const botonBorrar = (g: Garantia, conTexto = false) => (
    <button
      onClick={() => borrar(g)}
      disabled={borrando === g.gar_codi}
      className="inline-flex items-center gap-1 h-8 px-2 md:px-3 rounded text-xs font-medium transition-all bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-500/25 disabled:opacity-50"
      title="Eliminar pedido"
    >
      {borrando === g.gar_codi ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
      <span className={conTexto ? '' : 'hidden lg:inline'}>Borrar</span>
    </button>
  )

  return (
    <main className="min-h-screen bg-background px-4 md:px-6 py-8">
      <div className="mx-auto max-w-7xl">
        <AppHeader />

        <Link
          href={ROUTES.HOME}
          className="mb-4 inline-flex items-center gap-2 h-9 rounded-lg bg-primary px-4 md:px-5 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary/90"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
          <span className="hidden sm:inline">Volver al menu</span>
          <span className="sm:hidden">Volver</span>
        </Link>

        <div className="rounded-lg border border-border bg-card/90 p-4 md:p-6 backdrop-blur-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
            <div>
              <h1 className="text-xl md:text-2xl font-semibold text-foreground">Mis Garantías</h1>
              {revendedor && (
                <p className="text-xs md:text-sm text-muted-foreground">Revendedor: {revendedor.nombre}</p>
              )}
            </div>
            <div className="flex gap-2">
              <Link
                href={ROUTES.PEDIDO_GARANTIA}
                className="inline-flex items-center justify-center gap-2 h-9 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" />
                Nuevo pedido
              </Link>
              <button
                onClick={cargar}
                disabled={loading || !revendedor}
                className="inline-flex items-center justify-center gap-2 h-9 rounded-lg bg-secondary px-4 text-xs font-semibold text-secondary-foreground transition-all hover:bg-secondary/80 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
            </div>
          </div>

          {aviso && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-green-500/40 bg-green-500/10 px-4 py-3 text-sm text-green-600 dark:text-green-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="flex-1">{aviso}</span>
              <button onClick={() => setAviso(null)} className="rounded p-0.5 hover:bg-green-500/20" title="Cerrar">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {!revendedor ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>Debe iniciar sesión como revendedor primero</p>
              <Link href={ROUTES.HOME} className="mt-4 inline-block text-primary hover:underline">
                Ir al menú principal
              </Link>
            </div>
          ) : loading && garantias.length === 0 ? (
            <div className="text-center py-12">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto text-primary mb-2" />
              <p className="text-muted-foreground">Cargando pedidos de garantía...</p>
            </div>
          ) : garantias.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>No hay pedidos de garantía registrados.</p>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-4 md:mx-0">
              <table className="w-full text-xs md:text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-3 md:px-4 font-semibold text-foreground">N°</th>
                    <th className="text-left py-3 px-3 md:px-4 font-semibold text-foreground">Cargado</th>
                    <th className="text-left py-3 px-3 md:px-4 font-semibold text-foreground">Comprador</th>
                    <th className="text-left py-3 px-3 md:px-4 font-semibold text-foreground">Vehículo</th>
                    <th className="text-left py-3 px-3 md:px-4 font-semibold text-foreground">Pieza con falla</th>
                    <th className="text-center py-3 px-3 md:px-4 font-semibold text-foreground">Estado</th>
                    <th className="text-left py-3 px-3 md:px-4 font-semibold text-foreground">Procesado</th>
                    <th className="text-center py-3 px-3 md:px-4 font-semibold text-foreground">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {garantias.map((g) => (
                    <tr key={g.gar_codi} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-3 md:px-4 font-mono text-xs">{g.gar_codi}</td>
                      <td className="py-3 px-3 md:px-4 whitespace-nowrap text-xs">{formatearFechaHora(g.gar_fcre)}</td>
                      <td className="py-3 px-3 md:px-4 text-xs">{g.gar_nomb}</td>
                      <td className="py-3 px-3 md:px-4 text-xs">{vehiculo(g)}</td>
                      <td className="py-3 px-3 md:px-4 text-xs max-w-[220px] truncate" title={g.gar_piez}>{g.gar_piez || '-'}</td>
                      <td className="py-3 px-3 md:px-4 text-center"><EstadoBadge g={g} /></td>
                      <td className="py-3 px-3 md:px-4 whitespace-nowrap text-xs text-muted-foreground">{g.gar_fmod ? formatearFechaHora(g.gar_fmod) : '-'}</td>
                      <td className="py-3 px-3 md:px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setDetalle(g)}
                            className="inline-flex items-center gap-1 h-8 px-2 md:px-3 rounded text-xs font-medium transition-all bg-secondary text-secondary-foreground hover:bg-secondary/80"
                            title="Ver detalle"
                          >
                            <Eye className="h-3 w-3" />
                            <span className="hidden sm:inline">Ver más</span>
                          </button>
                          {g.editable ? (
                            <Link
                              href={linkEditar(g)}
                              className="inline-flex items-center gap-1 h-8 px-2 md:px-3 rounded text-xs font-medium transition-all bg-primary/15 text-primary hover:bg-primary/25"
                              title="Editar pedido"
                            >
                              <Pencil className="h-3 w-3" />
                              <span className="hidden sm:inline">Editar</span>
                            </Link>
                          ) : null}
                          {g.editable ? botonBorrar(g) : (
                            <span
                              className="inline-flex items-center justify-center h-8 w-8 rounded text-muted-foreground"
                              title="Procesado por Centro Motos: ya no se puede editar"
                            >
                              <Lock className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Detalle (solo lecturaa) */}
      {detalle && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 md:p-8" onClick={() => setDetalle(null)}>
          <div className="w-full max-w-5xl rounded-xl border border-border bg-card shadow-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 md:px-6 py-4">
              <div className="flex items-center gap-3 min-w-0">
                <h2 className="text-lg font-semibold truncate">Pedido de Garantía N° {detalle.gar_codi}</h2>
                <EstadoBadge g={detalle} />
              </div>
              <div className="flex items-center gap-2">
                {detalle.editable && botonBorrar(detalle, true)}
                {detalle.editable && (
                  <Link
                    href={linkEditar(detalle)}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Link>
                )}
                <button onClick={() => setDetalle(null)} className="rounded-lg p-1 hover:bg-accent" title="Cerrar">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            {!detalle.editable && (
              <div className="mx-4 md:mx-6 mt-4 flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                Este pedido ya fue procesado por Centro Motos y no se puede modificar ni eliminar.
              </div>
            )}
            <div className="p-4 md:p-6">
              <GarantiaDetalle g={detalle} />
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
