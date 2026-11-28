import { CATEGORIAS } from '../lib/categorias.js'
import { partesDeFecha } from '../utils/fechas.js'
import { resumirActividad } from '../utils/vinedo.js'
import DetalleFumigacion from './DetalleFumigacion.jsx'

const masRecientePrimero = (a, b) =>
  b.fecha.localeCompare(a.fecha) || b.created_at.localeCompare(a.created_at)

// Historial cronológico: fecha grande, categoría, procedencia y resumen.
export default function ListaActividades({
  actividades,
  nombreDeLugar,
  verRecetas = false,
}) {
  return (
    <ol className="space-y-3">
      {[...actividades].sort(masRecientePrimero).map((actividad) => {
        const { corto, Icono, estilo } = CATEGORIAS[actividad.categoria]
        const { dia, mes, anio } = partesDeFecha(actividad.fecha)
        return (
          <li
            key={actividad.id}
            className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
          >
            <time
              dateTime={actividad.fecha}
              className="flex w-14 shrink-0 flex-col items-center border-r border-stone-200 pr-4"
            >
              <span className="text-2xl leading-none font-bold text-vino-800">
                {dia}
              </span>
              <span className="text-sm font-medium uppercase">{mes}</span>
              <span className="text-xs text-stone-500">{anio}</span>
            </time>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${estilo}`}
                >
                  <Icono className="size-3.5" />
                  {corto}
                </span>
                <span className="text-xs text-stone-500">
                  {nombreDeLugar(actividad.parcela_id)}
                </span>
                {actividad.pendiente_sincronizar && (
                  <span className="rounded-full bg-yellow-300 px-2.5 py-0.5 text-xs font-semibold text-yellow-950">
                    Pendiente de sincronizar
                  </span>
                )}
              </div>
              {actividad.categoria === 'fumigacion' ? (
                <DetalleFumigacion
                  detalles={actividad.detalles}
                  verReceta={verRecetas}
                />
              ) : (
                <p className="text-sm font-medium break-words">
                  {resumirActividad(actividad)}
                </p>
              )}
              {actividad.observaciones && (
                <p className="text-sm break-words whitespace-pre-line text-stone-600">
                  {actividad.observaciones}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
