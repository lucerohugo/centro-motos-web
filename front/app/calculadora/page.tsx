'use client'

import Link from "next/link"
import { useState } from "react"
import { ArrowLeft, Calculator } from "lucide-react"
import { AppHeader } from "@/components/app-header"
import { ROUTES } from "@/lib/routes.config"


const COEFICIENTES: Record<number, number | null> = {
  1: 1, // sin recargo
  3: 1.180, //recargo del 1,180
  6: 1.220, //recargo del 2,220
  9: 1.285, //recargo del 1,285
  12: 1.38, //recargo del 1,38
  18: 1.55, //recargo del 1,55
}

const CUOTAS = Object.keys(COEFICIENTES).map(Number)

const formatoMoneda = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

// Convierte "1.000.000,50" -> 1000000.5
function parsearMonto(valor: string): number {
  const limpio = valor.replace(/\./g, '').replace(',', '.')
  const n = parseFloat(limpio)
  return isNaN(n) ? 0 : n
}

export default function CalculadoraPage() {
  const [montoTexto, setMontoTexto] = useState('')
  const [cuotas, setCuotas] = useState(1)

  const monto = parsearMonto(montoTexto)
  const coeficiente = COEFICIENTES[cuotas]
  const montoSolicitar = coeficiente != null ? monto * coeficiente : null
  const montoCuota = montoSolicitar != null ? montoSolicitar / cuotas : null

  const handleMontoChange = (valor: string) => {
    // Solo dígitos, puntos y una coma decimal
    setMontoTexto(valor.replace(/[^\d.,]/g, ''))
  }

  const handleMontoBlur = () => {
    if (montoTexto.trim() === '') return
    setMontoTexto(formatoMoneda.format(monto))
  }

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

        <div className="mx-auto max-w-xl rounded-lg border border-border bg-card/90 p-4 md:p-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-1">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent">
              <Calculator className="h-5 w-5 text-primary" strokeWidth={2} />
            </div>
            <h1 className="text-xl md:text-2xl font-semibold text-foreground">
              Calculadora
            </h1>
          </div>
          <p className="mb-6 text-xs md:text-sm text-muted-foreground">
            Tarjetas Visa o Mastercard Bancarizadas
          </p>

          <div className="flex flex-col gap-5">
            {/* Monto a financiar */}
            <div>
              <label htmlFor="monto" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Ingrese el monto a financiar
              </label>
              <div className="flex items-center rounded-lg border border-border bg-background px-3 focus-within:border-primary transition-all">
                <span className="text-sm text-muted-foreground">$</span>
                <input
                  id="monto"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0,00"
                  value={montoTexto}
                  onChange={(e) => handleMontoChange(e.target.value)}
                  onBlur={handleMontoBlur}
                  onFocus={(e) => e.target.select()}
                  className="h-10 w-full bg-transparent px-2 text-right text-sm font-semibold text-foreground outline-none placeholder:text-muted-foreground"
                />
              </div>
            </div>

            {/* Cantidad de cuotas */}
            <div>
              <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Cantidad de cuotas
              </span>
              <div className="grid grid-cols-6 gap-2">
                {CUOTAS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCuotas(c)}
                    className={`h-10 rounded-lg border text-sm font-semibold transition-all ${
                      cuotas === c
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background text-foreground hover:border-primary hover:bg-accent'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Resultados */}
            <div className="flex flex-col gap-3 border-t border-border pt-5">
              <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
                <span className="text-sm text-muted-foreground">Monto a solicitar</span>
                <span className="text-sm font-semibold text-foreground">
                  {montoSolicitar != null ? `$ ${formatoMoneda.format(montoSolicitar)}` : 'ERROR'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-primary/30 bg-primary/5 px-4 py-4">
                <span className="text-sm font-semibold text-foreground">Monto por cuota</span>
                <span className="text-lg font-bold text-primary">
                  {montoCuota != null ? `$ ${formatoMoneda.format(montoCuota)}` : 'ERROR'}
                </span>
              </div>

              {coeficiente == null && (
                <p className="text-xs text-destructive">
                  No hay coeficiente definido para {cuotas} cuotas.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
