'use client'

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, Search, ChevronDown, Loader2, Paperclip, X, Plus, Lock } from "lucide-react"
import { AppHeader } from "@/components/app-header"
import { FormSection, FormField, inputClass, selectClass } from "@/components/form-section"
import { ROUTES } from "@/lib/routes.config"
import { useLocalidades, useMarcas } from "@/lib/use-dbf"
import type { Localidad } from "@/lib/types"
import { leerLoginRevendedor } from "../login-form"
import { API_GESTION as API_URL, type Garantia, type GarantiaArchivo, mensajeError, urlArchivo } from "@/components/garantia-detalle"

type Opcion = { codigo: number; nombre: string }

const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const FORM_INICIAL = {
  gar_fech: hoy(),
  gar_conc: '',
  // comprador
  gar_nomb: '',
  gar_dire: '',
  loc_codi: '',
  gar_tele: '',
  gar_mail: '',
  gar_fnac: '',
  gar_ndoc: '',
  // vehículo
  mar_codi: '',
  art_codi: '',
  col_codi: '',
  gar_nmot: '',
  gar_ncha: '',
  gar_kilo: '',
  gar_nfac: '',
  // reclamo
  gar_piez: '',
  gar_cant: '1',
  col_piez: '',
  gar_obco: '',
  gar_obme: '',
  // mecánico
  gar_mnom: '',
  gar_mtel: '',
}

type FormKey = keyof typeof FORM_INICIAL

const ARCHIVOS = [
  // key = sección (gaa_tipo en GarantiaArchivo). Se pueden adjuntar varios por sección.
  { key: 'FMOT', label: 'Foto de motor o chasis', accept: 'image/*' },
  { key: 'FGEN', label: 'Foto de la moto vista general', accept: 'image/*' },
  { key: 'FPIE', label: 'Foto de la pieza dañada', accept: 'image/*' },
  { key: 'VIDE', label: 'Video demostrativo de falla', accept: 'video/*' },
  { key: 'FSER', label: 'Foto realización de service', accept: 'image/*' },
] as const

type ArchivoKey = typeof ARCHIVOS[number]['key']

const limpiarNombreLocalidad = (nombre: string) => nombre.replace(/\s*\(\d+\)\s*$/, '')

// DNI: solo números, máximo 8 dígitos, con puntos de miles -> 43.132.385
const formatearDni = (valor: string) =>
  valor.replace(/\D/g, '').slice(0, 8).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export default function PedidoGarantiaPage() {
  const [form, setForm] = useState(FORM_INICIAL)
  const [archivos, setArchivos] = useState<Partial<Record<ArchivoKey, File[]>>>({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  // Modo edición (?editar=N°): solo mientras Centro Motos no lo procesó
  const [editarId, setEditarId] = useState<number | null>(null)
  const [cargandoPedido, setCargandoPedido] = useState(false)
  const [bloqueado, setBloqueado] = useState<string | null>(null)
  const [archivosExistentes, setArchivosExistentes] = useState<GarantiaArchivo[]>([])
  const [eliminarArchivos, setEliminarArchivos] = useState<number[]>([])

  // Localidad (buscador)
  const { localidades } = useLocalidades()
  const [busquedaLocalidad, setBusquedaLocalidad] = useState('')
  const [localidadListOpen, setLocalidadListOpen] = useState(false)

  // Marca / Modelo / Color
  const marcas = useMarcas()
  const [modelos, setModelos] = useState<Opcion[]>([])
  const [cargandoModelos, setCargandoModelos] = useState(false)
  const [colores, setColores] = useState<Opcion[]>([])

  // Colores
  useEffect(() => {
    fetch(`${API_URL}/colores/`)
      .then(r => r.json())
      .then(data => {
        const lista = Array.isArray(data) ? data : data.results ?? []
        setColores(lista.map((c: any) => ({ codigo: c.col_codi, nombre: c.col_nomb })))
      })
      .catch(() => setColores([]))
  }, [])

  // Cargar el pedido a editar
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get('editar'))
    if (!id) return
    setEditarId(id)
    setCargandoPedido(true)
    fetch(`${API_URL}/garantias/${id}/`)
      .then(async r => {
        if (!r.ok) throw new Error(`Error ${r.status}`)
        return r.json() as Promise<Garantia>
      })
      .then(g => {
        const revendedor = leerLoginRevendedor()
        if (!revendedor || revendedor.id !== g.rev_codi) {
          setBloqueado('Este pedido de garantía no pertenece al revendedor logueado.')
          return
        }
        if (!g.editable) {
          setBloqueado(`El pedido N° ${g.gar_codi} ya fue procesado por Centro Motos (${g.gar_esta_nomb}) y no se puede modificar.`)
          return
        }
        const txt = (v: unknown) => (v == null ? '' : String(v))
        setForm({
          gar_fech: txt(g.gar_fech),
          gar_conc: txt(g.gar_conc),
          gar_nomb: txt(g.gar_nomb),
          gar_dire: txt(g.gar_dire),
          loc_codi: txt(g.loc_codi),
          gar_tele: txt(g.gar_tele),
          gar_mail: txt(g.gar_mail),
          gar_fnac: txt(g.gar_fnac),
          gar_ndoc: txt(g.gar_ndoc),
          mar_codi: txt(g.mar_codi),
          art_codi: txt(g.art_codi),
          col_codi: txt(g.col_codi),
          gar_nmot: txt(g.gar_nmot),
          gar_ncha: txt(g.gar_ncha),
          gar_kilo: txt(g.gar_kilo),
          gar_nfac: txt(g.gar_nfac),
          gar_piez: txt(g.gar_piez),
          gar_cant: txt(g.gar_cant) || '1',
          col_piez: txt(g.col_piez),
          gar_obco: txt(g.gar_obco),
          gar_obme: txt(g.gar_obme),
          gar_mnom: txt(g.gar_mnom),
          gar_mtel: txt(g.gar_mtel),
        })
        if (g.loc_codi) setBusquedaLocalidad(`${g.loc_codi} - ${limpiarNombreLocalidad(g.loc_nomb ?? '')}`)
        setArchivosExistentes(g.archivos ?? [])
      })
      .catch(err => setBloqueado('No se pudo cargar el pedido: ' + (err instanceof Error ? err.message : String(err))))
      .finally(() => setCargandoPedido(false))
  }, [])

  // Modelos según la marca elegida
  useEffect(() => {
    if (!form.mar_codi) {
      setModelos([])
      return
    }
    let activo = true
    setCargandoModelos(true)
    fetch(`${API_URL}/articulos/?mar_codi=${form.mar_codi}`)
      .then(r => r.json())
      .then(data => {
        if (!activo) return
        const lista = Array.isArray(data) ? data : data.results ?? []
        setModelos(
          lista
            .map((a: any) => ({ codigo: a.art_codi, nombre: a.art_nomb }))
            .sort((a: Opcion, b: Opcion) => a.nombre.localeCompare(b.nombre))
        )
      })
      .catch(() => activo && setModelos([]))
      .finally(() => activo && setCargandoModelos(false))
    return () => { activo = false }
  }, [form.mar_codi])

  const localidadesFiltradas = useMemo(() => {
    const busqueda = busquedaLocalidad.trim().toLowerCase()
    if (!busqueda) return localidades
    return localidades.filter(loc =>
      loc.loc_nomb.toLowerCase().includes(busqueda) ||
      loc.loc_codi.toString().includes(busqueda)
    )
  }, [localidades, busquedaLocalidad])

  const localidadSeleccionada = localidades.find(l => l.loc_codi.toString() === form.loc_codi)

  const agregarArchivos = (key: ArchivoKey, files: FileList | null) => {
    if (!files || files.length === 0) return
    const nuevos = Array.from(files)
    setArchivos(prev => ({ ...prev, [key]: [...(prev[key] ?? []), ...nuevos] }))
  }

  const quitarArchivo = (key: ArchivoKey, index: number) => {
    setArchivos(prev => ({ ...prev, [key]: (prev[key] ?? []).filter((_, i) => i !== index) }))
  }

  const set = (key: FormKey, value: string) => setForm(f => ({ ...f, [key]: value }))

  const handleSelectLocalidad = (loc: Localidad) => {
    set('loc_codi', loc.loc_codi.toString())
    setBusquedaLocalidad(`${loc.loc_codi} - ${limpiarNombreLocalidad(loc.loc_nomb)}`)
    setLocalidadListOpen(false)
  }

  const handleMarcaChange = (value: string) => {
    setForm(f => ({ ...f, mar_codi: value, art_codi: '' }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const revendedor = leerLoginRevendedor()
    if (!revendedor) {
      setError('No hay un revendedor logueado. Vuelva al menú e inicie sesión.')
      return
    }

    if (!form.gar_conc.trim()) {
      setError('Complete el concesionario.')
      return
    }
    if (!form.gar_nomb.trim()) {
      setError('Complete el apellido y nombres del comprador.')
      return
    }

    const data = new FormData()
    data.append('rev_codi', String(revendedor.id))
    Object.entries(form).forEach(([key, value]) => {
      if (editarId) {
        // Al editar se mandan todos: un vacío borra el valor anterior (queda en null)
        data.append(key, value.trim())
      } else if (value.trim() !== '') {
        // Al crear los vacíos no se mandan (FKs, fechas y números opcionales quedan en null)
        data.append(key, value.trim())
      }
    })
    Object.entries(archivos).forEach(([key, lista]) => {
      lista?.forEach(file => data.append(key, file))
    })
    eliminarArchivos.forEach(id => data.append('eliminar_archivos', String(id)))

    setEnviando(true)
    try {
      const url = editarId ? `${API_URL}/garantias/${editarId}/` : `${API_URL}/garantias/`
      const response = await fetch(url, { method: editarId ? 'PATCH' : 'POST', body: data })
      const json = await response.json().catch(() => null)
      if (!response.ok) {
        setError(`No se pudo ${editarId ? 'guardar' : 'enviar'} el pedido. ${mensajeError(json, response.status)}`)
        return
      }
      // Ir a Mis Garantías, que muestra el aviso con el N° del pedido
      router.push(`${ROUTES.MIS_GARANTIAS}?${editarId ? 'editado' : 'enviado'}=${json.gar_codi}`)
    } catch (err) {
      setError('Error de conexión: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setEnviando(false)
    }
  }

  const input = (key: FormKey, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input
      {...props}
      value={form[key]}
      onChange={(e) => set(key, e.target.value)}
      className={`${inputClass} w-full`}
    />
  )

  return (
    <main className="min-h-screen bg-background px-4 md:px-6 py-8">
      <div className="mx-auto max-w-7xl">
        <AppHeader />

        <Link
          href={ROUTES.MIS_GARANTIAS}
          className="mb-4 inline-flex items-center gap-2 h-9 rounded-lg bg-primary px-4 md:px-5 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary/90"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
          <span className="hidden sm:inline">Volver a Mis Garantías</span>
          <span className="sm:hidden">Volver</span>
        </Link>

        {cargandoPedido ? (
          <div className="text-center py-12">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-2" />
            <p className="text-muted-foreground">Cargando pedido...</p>
          </div>
        ) : bloqueado ? (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-5 py-6 text-sm text-muted-foreground">
            <Lock className="h-5 w-5 shrink-0" />
            {bloqueado}
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <h1 className="text-xl md:text-2xl font-semibold text-foreground">
            {editarId ? `Editar Pedido de Garantía N° ${editarId}` : 'Pedido de Garantía'}
          </h1>

          <FormSection title="Encabezado">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-x-4 gap-y-4 items-start">
              <FormField label="Fecha" className="lg:col-span-3">{input('gar_fech', { type: 'date', required: true })}</FormField>
              <FormField label="Concesionario" className="lg:col-span-9">
                {input('gar_conc', { required: true })}
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Datos del comprador">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-x-4 gap-y-4 items-start">
              <FormField label="Apellido y Nombre" className="sm:col-span-2 lg:col-span-6">{input('gar_nomb', { required: true })}</FormField>
              <FormField label="Dirección" className="sm:col-span-2 lg:col-span-6">{input('gar_dire')}</FormField>

              {/* Localidad con buscador */}
              <FormField label="Localidad y Provincia" className="sm:col-span-2 lg:col-span-6">
                <div className="relative flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      value={busquedaLocalidad}
                      onChange={(e) => {
                        setBusquedaLocalidad(e.target.value)
                        set('loc_codi', '')
                        if (!localidadListOpen) setLocalidadListOpen(true)
                      }}
                      placeholder="Buscar por código o nombre de localidad..."
                      className={`${inputClass} w-full pl-9`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setLocalidadListOpen(!localidadListOpen)}
                    className="h-9 px-2.5 rounded-lg border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground transition-colors flex items-center"
                  >
                    <ChevronDown className={`h-4 w-4 transition-transform ${localidadListOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>
                {localidadListOpen && (
                  <div className="rounded-lg border border-border overflow-hidden max-h-44 overflow-y-auto">
                    {localidadesFiltradas.length === 0 ? (
                      <div className="px-3 py-3 text-center text-xs text-muted-foreground">No se encontraron localidades</div>
                    ) : (
                      localidadesFiltradas.slice(0, 100).map((loc) => (
                        <div
                          key={loc.loc_codi}
                          onClick={() => handleSelectLocalidad(loc)}
                          className={`cursor-pointer px-3 py-2 text-xs border-b border-border/50 last:border-0 hover:bg-muted ${form.loc_codi === loc.loc_codi.toString() ? 'bg-primary/10' : ''}`}
                        >
                          {loc.loc_codi} - {limpiarNombreLocalidad(loc.loc_nomb)}
                          {(loc as any).pci_nomb && <span className="text-muted-foreground"> ({(loc as any).pci_nomb})</span>}
                        </div>
                      ))
                    )}
                  </div>
                )}
                {localidadSeleccionada && !localidadListOpen && (
                  <span className="text-[11px] text-muted-foreground">
                    {limpiarNombreLocalidad(localidadSeleccionada.loc_nomb)}
                    {(localidadSeleccionada as any).pci_nomb ? `, ${(localidadSeleccionada as any).pci_nomb}` : ''}
                  </span>
                )}
              </FormField>

              <FormField label="Teléfono" className="lg:col-span-6">
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={20}
                  value={form.gar_tele}
                  onChange={(e) => set('gar_tele', e.target.value.replace(/\D/g, '').slice(0, 20))}
                  className={`${inputClass} w-full`}
                />
              </FormField>
              <FormField label="Correo electrónico" className="lg:col-span-6">{input('gar_mail', { type: 'email' })}</FormField>
              <FormField label="Fecha de nacimiento" className="lg:col-span-3">{input('gar_fnac', { type: 'date' })}</FormField>
              <FormField label="N° doc. de identidad" className="lg:col-span-3">
                <input
                  value={form.gar_ndoc}
                  onChange={(e) => set('gar_ndoc', formatearDni(e.target.value))}
                  inputMode="numeric"
                  maxLength={10}
                  className={`${inputClass} w-full`}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Datos del vehículo">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-x-4 gap-y-4 items-start">
              <FormField label="Marca" className="lg:col-span-3">
                <select value={form.mar_codi} onChange={(e) => handleMarcaChange(e.target.value)} className={`${selectClass} w-full`}>
                  <option value="">Seleccione marca...</option>
                  {marcas.map(m => <option key={m.mar_codi} value={m.mar_codi}>{m.mar_nomb}</option>)}
                </select>
              </FormField>
              <FormField label="Modelo" className="lg:col-span-3">
                <select
                  value={form.art_codi}
                  onChange={(e) => set('art_codi', e.target.value)}
                  disabled={!form.mar_codi || cargandoModelos}
                  className={`${selectClass} w-full disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <option value="">
                    {!form.mar_codi ? 'Elija primero la marca' : cargandoModelos ? 'Cargando...' : 'Seleccione modelo...'}
                  </option>
                  {modelos.map(m => <option key={m.codigo} value={m.codigo}>{m.nombre}</option>)}
                </select>
              </FormField>
              <FormField label="Color" className="lg:col-span-3">
                <select value={form.col_codi} onChange={(e) => set('col_codi', e.target.value)} className={`${selectClass} w-full`}>
                  <option value="">Seleccione color...</option>
                  {colores.map(c => <option key={c.codigo} value={c.codigo}>{c.nombre}</option>)}
                </select>
              </FormField>
              <FormField label="Kilometraje actual" className="lg:col-span-3">{input('gar_kilo', { type: 'number', min: 0 })}</FormField>
              <FormField label="N° de motor" className="lg:col-span-4">{input('gar_nmot')}</FormField>
              <FormField label="N° de chasis" className="lg:col-span-4">{input('gar_ncha')}</FormField>
              <FormField label="N° de factura" className="sm:col-span-2 lg:col-span-4">{input('gar_nfac')}</FormField>
            </div>
          </FormSection>

          <FormSection title="Detalles del reclamo">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-x-4 gap-y-4 items-start">
              <FormField label="Pieza con falla" className="sm:col-span-2 lg:col-span-6">
                <textarea value={form.gar_piez} onChange={(e) => set('gar_piez', e.target.value)} rows={2} maxLength={150}
                  className={`${inputClass} h-auto w-full py-2 resize-y`} />
              </FormField>
              <FormField label="Cantidad" className="lg:col-span-2">{input('gar_cant', { type: 'number', min: 1 })}</FormField>
              <FormField label="Color" className="lg:col-span-4">
                <select value={form.col_piez} onChange={(e) => set('col_piez', e.target.value)} className={`${selectClass} w-full`}>
                  <option value="">Seleccione color...</option>
                  {colores.map(c => <option key={c.codigo} value={c.codigo}>{c.nombre}</option>)}
                </select>
              </FormField>
              <FormField label="Observación del concesionario" className="sm:col-span-2 lg:col-span-6">
                <textarea value={form.gar_obco} onChange={(e) => set('gar_obco', e.target.value)} rows={4}
                  className={`${inputClass} h-auto w-full py-2 resize-y`} />
              </FormField>
              <FormField label="Observación del mecánico" className="sm:col-span-2 lg:col-span-6">
                <textarea value={form.gar_obme} onChange={(e) => set('gar_obme', e.target.value)} rows={4}
                  className={`${inputClass} h-auto w-full py-2 resize-y`} />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Imágenes / Videos">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-x-4 gap-y-4 items-start">
              {ARCHIVOS.map(a => {
                const lista = archivos[a.key] ?? []
                const existentes = archivosExistentes.filter(x => x.gaa_tipo === a.key && !eliminarArchivos.includes(x.gaa_codi))
                return (
                  <FormField key={a.key} label={a.label}>
                    <div className="flex flex-col gap-1.5 min-w-0">
                      {existentes.map((archivo, i) => (
                        <div
                          key={archivo.gaa_codi}
                          className="flex items-center gap-2 h-9 rounded-lg border border-input bg-muted/40 pl-3 pr-1 text-xs min-w-0"
                        >
                          <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <a href={urlArchivo(archivo.gaa_arch)} target="_blank" rel="noopener noreferrer" className="flex-1 truncate text-primary hover:underline">
                            Archivo cargado {existentes.length > 1 ? i + 1 : ''}
                          </a>
                          <button
                            type="button"
                            onClick={() => setEliminarArchivos(prev => [...prev, archivo.gaa_codi])}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-colors"
                            title="Quitar archivo"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                      {lista.map((file, i) => (
                        <div
                          key={`${file.name}-${i}`}
                          className="flex items-center gap-2 h-9 rounded-lg border border-input bg-background pl-3 pr-1 text-xs min-w-0"
                        >
                          <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="flex-1 truncate text-foreground" title={file.name}>{file.name}</span>
                          <button
                            type="button"
                            onClick={() => quitarArchivo(a.key, i)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-colors"
                            title="Quitar archivo"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                      <label className="flex items-center gap-2 h-9 rounded-lg border border-dashed border-input bg-background px-3 text-xs text-muted-foreground cursor-pointer hover:border-primary hover:text-foreground transition-colors">
                        <Plus className="h-3.5 w-3.5 shrink-0" />
                        {lista.length + existentes.length === 0 ? 'Adjuntar' : 'Agregar otro'}
                        <input
                          type="file"
                          accept={a.accept}
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            agregarArchivos(a.key, e.target.files)
                            e.target.value = '' // permite volver a elegir el mismo archivo
                          }}
                        />
                      </label>
                    </div>
                  </FormField>
                )
              })}
            </div>
          </FormSection>

          <FormSection title="Datos del mecánico interviniente">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-x-4 gap-y-4 items-start">
              <FormField label="Apellido y Nombre" className="lg:col-span-8">{input('gar_mnom')}</FormField>
              <FormField label="N° de teléfono" className="lg:col-span-4">
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={20}
                  value={form.gar_mtel}
                  onChange={(e) => set('gar_mtel', e.target.value.replace(/\D/g, '').slice(0, 20))}
                  className={`${inputClass} w-full`}
                />
              </FormField>
            </div>
          </FormSection>

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="flex items-center justify-center gap-2 h-11 sm:self-end sm:min-w-64 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            {enviando
              ? (editarId ? 'Guardando...' : 'Enviando...')
              : (editarId ? 'Guardar cambios' : 'Enviar pedido de garantía')}
          </button>
        </form>
        )}
      </div>
    </main>
  )
}
