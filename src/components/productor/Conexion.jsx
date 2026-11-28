import { CloudUpload, LoaderCircle, Wifi, WifiOff } from 'lucide-react'
import { CATEGORIAS, nombreDeParcela } from '../../lib/categorias.js'
import { fechaLarga } from '../../utils/fechas.js'

// Estado de la conexión e interruptor para demostrar el modo sin señal.
export function IndicadorConexion({ conectado, simulado, onSimular }) {
  const Icono = conectado ? Wifi : WifiOff
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span
        role="status"
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
          conectado
            ? 'bg-emerald-100 text-emerald-800'
            : 'bg-amber-200 text-amber-900'
        }`}
      >
        <Icono className="size-3.5" />
        {conectado ? 'En línea' : 'Sin conexión'}
      </span>
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs text-stone-600">
        <input
          type="checkbox"
          role="switch"
          checked={simulado}
          onChange={(e) => onSimular(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="relative h-5 w-9 rounded-full bg-stone-300 transition-colors peer-checked:bg-amber-500 peer-focus-visible:ring-2 peer-focus-visible:ring-vino-500 after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4"
        />
        Simular sin señal
      </label>
    </div>
  )
}

export function BannerPendientes({
  cola,
  conectado,
  sincronizando,
  onSincronizar,
  onDescartar,
  parcelas,
  terrenos,
}) {
  if (cola.length === 0) return null

  const descartar = (id) => {
    if (window.confirm('¿Descartar este registro? Se borrará de este dispositivo.'))
      onDescartar(id)
  }

  return (
    <section
      aria-label="Sincronización pendiente"
      className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <CloudUpload className="size-5 shrink-0" />
          {cola.length === 1
            ? '1 actividad pendiente de sincronizar'
            : `${cola.length} actividades pendientes de sincronizar`}
        </p>
        <button
          type="button"
          className="boton-secundario"
          onClick={onSincronizar}
          disabled={!conectado || sincronizando}
        >
          {sincronizando && <LoaderCircle className="size-4 animate-spin" />}
          Sincronizar ahora
        </button>
      </div>
      <p className="text-xs">
        {conectado
          ? 'Están guardadas en este dispositivo.'
          : 'Están guardadas en este dispositivo y se enviarán al recuperar la señal.'}
      </p>
      {cola
        .filter((r) => r.error)
        .map((r) => (
          <div
            key={r.id}
            role="alert"
            className="flex flex-wrap items-center gap-2 rounded-lg bg-red-50 p-2 text-xs text-red-800"
          >
            <span className="flex-1">
              No se pudo enviar {CATEGORIAS[r.categoria]?.corto} del{' '}
              {fechaLarga(r.fecha)} (
              {nombreDeParcela(r.parcela_id, parcelas, terrenos)}): {r.error}
            </span>
            <button
              type="button"
              className="boton-secundario"
              onClick={() => descartar(r.id)}
            >
              Descartar
            </button>
          </div>
        ))}
    </section>
  )
}
