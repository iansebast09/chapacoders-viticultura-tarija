import { CircleCheck, LoaderCircle, TriangleAlert } from 'lucide-react'
import { fechaCorta } from '../utils/fechas.js'

export function Cargando({ texto = 'Cargando…' }) {
  return (
    <p className="flex items-center gap-2 text-sm text-stone-600">
      <LoaderCircle className="size-4 animate-spin" />
      {texto}
    </p>
  )
}

export function ErrorDeCarga({ mensaje, onReintentar }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
    >
      {mensaje}
      <button type="button" className="boton-secundario" onClick={onReintentar}>
        Reintentar
      </button>
    </div>
  )
}

export function Vacio({ children }) {
  return (
    <p className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
      {children}
    </p>
  )
}

export function BadgeCarencia({ carencia }) {
  return carencia ? (
    <p className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white">
      <TriangleAlert className="size-4 shrink-0" />
      En carencia — No cosechar hasta {fechaCorta(carencia.hasta)}
    </p>
  ) : (
    <p className="flex items-center gap-1.5 rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800">
      <CircleCheck className="size-4 shrink-0" />
      Apta para cosechar
    </p>
  )
}

const ESTADOS = {
  postulado: ['Postulado', 'bg-amber-100 text-amber-900'],
  aceptado: ['Aceptado', 'bg-sky-100 text-sky-800'],
  entregado: ['Entregado', 'bg-emerald-100 text-emerald-800'],
  rechazado: ['Rechazado', 'bg-red-100 text-red-800'],
}

export function EstadoPostulacion({ estado }) {
  const [texto, estilo] = ESTADOS[estado] ?? [estado, 'bg-stone-200']
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${estilo}`}>
      {texto}
    </span>
  )
}
