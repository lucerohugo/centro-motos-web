'use client'

import { Paperclip } from "lucide-react"

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
export const API_GESTION = `${API_BASE_URL}/api/gestion`

export type EstadoGarantia = 'PEN' | 'REV' | 'APR' | 'REC'

export interface GarantiaArchivo {
  gaa_codi: number
  gaa_tipo: string
  gaa_tipo_nomb: string
  gaa_arch: string
}

export interface Garantia {
  gar_codi: number
  rev_codi: number
  rev_nomb: string | null
  gar_fech: string
  gar_conc: string
  gar_nomb: string
  gar_dire: string
  loc_codi: number | null
  loc_nomb: string | null
  pci_nomb: string | null
  gar_tele: string
  gar_mail: string
  gar_fnac: string | null
  gar_ndoc: string
  mar_codi: number | null
  mar_nomb: string | null
  art_codi: number | null
  art_nomb: string | null
  col_codi: number | null
  col_nomb: string | null
  gar_nmot: string
  gar_ncha: string
  gar_kilo: number | null
  gar_nfac: string
  gar_piez: string
  gar_cant: number
  col_piez: number | null
  col_piez_nomb: string | null
  gar_obco: string
  gar_obme: string
  archivos: GarantiaArchivo[]
  gar_mnom: string
  gar_mtel: string
  gar_esta: EstadoGarantia
  gar_esta_nomb: string
  editable: boolean
  gar_fcre: string | null
  gar_fedi: string | null
  gar_fmod: string | null
  gar_umod_nomb: string | null
}

export const ESTADOS: { value: EstadoGarantia; label: string }[] = [
  { value: 'PEN', label: 'Pendiente' },
  { value: 'REV', label: 'En revisión' },
  { value: 'APR', label: 'Aprobado' },
  { value: 'REC', label: 'Rechazado' },
]

export const ESTADO_ESTILO: Record<EstadoGarantia, string> = {
  PEN: 'bg-amber-500/20 text-amber-600 dark:text-amber-400',
  REV: 'bg-blue-500/20 text-blue-600 dark:text-blue-400',
  APR: 'bg-green-500/20 text-green-600 dark:text-green-400',
  REC: 'bg-red-500/20 text-red-600 dark:text-red-400',
}

// Secciones de archivos (gaa_tipo en GarantiaArchivo)
export const SECCIONES_ARCHIVOS: { key: string; label: string; accept: string }[] = [
  { key: 'FMOT', label: 'Foto de motor o chasis', accept: 'image/*' },
  { key: 'FGEN', label: 'Foto de la moto vista general', accept: 'image/*' },
  { key: 'FPIE', label: 'Foto de la pieza dañada', accept: 'image/*' },
  { key: 'VIDE', label: 'Video demostrativo de falla', accept: 'video/*' },
  { key: 'FSER', label: 'Foto realización de service', accept: 'image/*' },
]

/** '2026-12-01' -> '01/12/2026' */
export const formatearFecha = (iso: string | null) => {
  if (!iso) return '-'
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

/** ISO con hora -> '01/12/2026 09:15' (hora Argentina) */
export const formatearFechaHora = (iso: string | null) => {
  if (!iso) return '-'
  const fecha = new Date(iso)
  if (isNaN(fecha.getTime())) return '-'
  return fecha.toLocaleString('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  })
}

export const vehiculo = (g: Garantia) => [g.mar_nomb, g.art_nomb].filter(Boolean).join(' ') || '-'

// El backend puede devolver la URL absoluta o relativa (/media/...)
export const urlArchivo = (url: string) => (url.startsWith('http') ? url : `${API_BASE_URL}${url}`)

/** Convierte la respuesta de error de DRF en un texto legible */
export const mensajeError = (json: unknown, status: number) => {
  if (json && typeof json === 'object') {
    const obj = json as Record<string, unknown>
    if (typeof obj.error === 'string') return obj.error
    if (typeof obj.detail === 'string') return obj.detail
    return Object.entries(obj).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ')
  }
  return `Error ${status}`
}

export function EstadoBadge({ g }: { g: Pick<Garantia, 'gar_esta' | 'gar_esta_nomb'> }) {
  return (
    <span className={`inline-flex text-xs px-2 py-1 rounded-full font-medium whitespace-nowrap ${ESTADO_ESTILO[g.gar_esta]}`}>
      {g.gar_esta_nomb}
    </span>
  )
}

function Dato({ label, valor, className = '' }: { label: string; valor: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-0.5 ${className}`}>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground break-words whitespace-pre-line">{valor || '-'}</span>
    </div>
  )
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border">
      <div className="border-b border-border bg-accent/30 px-4 py-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-accent-foreground">{titulo}</h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-3 px-4 py-3">{children}</div>
    </div>
  )
}

/** Cuerpo del detalle de un pedido de garantía (solo lectura) */
export function GarantiaDetalle({ g }: { g: Garantia }) {
  return (
    <div className="flex flex-col gap-4">
      <Bloque titulo="Seguimiento">
        <Dato label="Pedido cargado" valor={formatearFechaHora(g.gar_fcre)} />
        <Dato label="Última edición del revendedor" valor={formatearFechaHora(g.gar_fedi)} />
        <Dato label="Procesado por Centro Motos" valor={formatearFechaHora(g.gar_fmod)} />
        <Dato label="Procesado por" valor={g.gar_umod_nomb} />
      </Bloque>

      <Bloque titulo="Encabezado">
        <Dato label="Fecha" valor={formatearFecha(g.gar_fech)} />
        <Dato label="Concesionario" valor={g.gar_conc} className="sm:col-span-2" />
        <Dato label="Revendedor" valor={g.rev_nomb} />
      </Bloque>

      <Bloque titulo="Datos del comprador">
        <Dato label="Apellido y nombre" valor={g.gar_nomb} className="sm:col-span-2" />
        <Dato label="N° doc. de identidad" valor={g.gar_ndoc} />
        <Dato label="Fecha de nacimiento" valor={formatearFecha(g.gar_fnac)} />
        <Dato label="Dirección" valor={g.gar_dire} className="sm:col-span-2" />
        <Dato label="Localidad y provincia" valor={[g.loc_nomb, g.pci_nomb].filter(Boolean).join(', ')} className="sm:col-span-2" />
        <Dato label="Teléfono" valor={g.gar_tele} />
        <Dato label="Correo electrónico" valor={g.gar_mail} className="lg:col-span-3" />
      </Bloque>

      <Bloque titulo="Datos del vehículo">
        <Dato label="Marca" valor={g.mar_nomb} />
        <Dato label="Modelo" valor={g.art_nomb} />
        <Dato label="Color" valor={g.col_nomb} />
        <Dato label="Kilometraje" valor={g.gar_kilo != null ? g.gar_kilo.toLocaleString('es-AR') : ''} />
        <Dato label="N° de motor" valor={g.gar_nmot} />
        <Dato label="N° de chasis" valor={g.gar_ncha} />
        <Dato label="N° de factura" valor={g.gar_nfac} className="sm:col-span-2" />
      </Bloque>

      <Bloque titulo="Detalles del reclamo">
        <Dato label="Pieza con falla" valor={g.gar_piez} className="sm:col-span-2" />
        <Dato label="Cantidad" valor={g.gar_cant} />
        <Dato label="Color de la pieza" valor={g.col_piez_nomb} />
        <Dato label="Observación del concesionario" valor={g.gar_obco} className="sm:col-span-2" />
        <Dato label="Observación del mecánico" valor={g.gar_obme} className="sm:col-span-2" />
      </Bloque>

      <Bloque titulo="Imágenes / Videos">
        {SECCIONES_ARCHIVOS.map(a => {
          const lista = (g.archivos ?? []).filter(x => x.gaa_tipo === a.key)
          return (
            <div key={a.key} className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{a.label}</span>
              {lista.length > 0 ? (
                lista.map((archivo, i) => (
                  <a
                    key={archivo.gaa_codi}
                    href={urlArchivo(archivo.gaa_arch)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    Ver archivo {lista.length > 1 ? i + 1 : ''}
                  </a>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">No adjuntado</span>
              )}
            </div>
          )
        })}
      </Bloque>

      <Bloque titulo="Datos del mecánico interviniente">
        <Dato label="Apellido y nombre" valor={g.gar_mnom} className="sm:col-span-2" />
        <Dato label="N° de teléfono" valor={g.gar_mtel} className="sm:col-span-2" />
      </Bloque>
    </div>
  )
}
