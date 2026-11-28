import { ChevronRight, Plus } from 'lucide-react'
import { contarParcelas, formatearNumero } from '../../lib/constantes.js'

export default function ListaTerrenos({
  terrenos,
  parcelas,
  onSeleccionar,
  onNuevo,
}) {
  return (
    <div className="space-y-3">
      <button type="button" className="boton-primario w-full" onClick={onNuevo}>
        <Plus className="size-4" />
        Nuevo Terreno
      </button>

      {terrenos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
          Aún no registraste terrenos. Crea el primero dibujando su área en el
          mapa.
        </p>
      ) : (
        <ul className="space-y-2">
          {terrenos.map((terreno) => (
            <li key={terreno.id}>
              <button
                type="button"
                onClick={() => onSeleccionar(terreno.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm transition-colors hover:border-vino-500"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {terreno.nombre}
                  </span>
                  <span className="block truncate text-sm text-stone-500">
                    {terreno.zona || 'Sin zona'}
                  </span>
                  <span className="mt-1 block text-sm">
                    {formatearNumero(terreno.hectareas_totales)} ha ·{' '}
                    {contarParcelas(
                      parcelas.filter((p) => p.terreno_id === terreno.id).length,
                    )}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-stone-400" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
