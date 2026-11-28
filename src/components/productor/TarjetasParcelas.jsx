import { Pencil } from 'lucide-react'
import { TIPOS_VINEDO, formatearNumero } from '../../lib/constantes.js'
import { hoyISO } from '../../utils/fechas.js'
import { carenciaEnFecha } from '../../utils/vinedo.js'
import { BadgeCarencia } from '../Avisos.jsx'
import EtapaStepper from './EtapaStepper.jsx'

export default function TarjetasParcelas({
  parcelas,
  actividades,
  onEtapa,
  onEditar,
}) {
  const hoy = hoyISO()

  return (
    <ul className="grid items-start gap-3 sm:grid-cols-2">
      {parcelas.map((parcela) => {
        const tipo =
          TIPOS_VINEDO.find((t) => t.valor === parcela.tipo_vinedo) ??
          TIPOS_VINEDO[1]
        return (
          <li
            key={parcela.id}
            className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-4 shrink-0 rounded-full ring-1 ring-stone-300"
                style={{ backgroundColor: parcela.color }}
              />
              <h4 className="min-w-0 flex-1 truncate font-semibold">
                {parcela.nombre}
              </h4>
              {onEditar && (
                <button
                  type="button"
                  onClick={() => onEditar(parcela)}
                  aria-label={`Editar ${parcela.nombre}`}
                  title="Editar parcela"
                  className="cursor-pointer rounded-lg p-2 text-stone-500 hover:bg-stone-100"
                >
                  <Pencil className="size-4" />
                </button>
              )}
            </div>

            <BadgeCarencia
              carencia={carenciaEnFecha(parcela.id, actividades, hoy)}
            />

            <div className="text-sm">
              <p className="text-vino-700">{parcela.variedad}</p>
              <p className="text-stone-600">
                {parcela.fecha_plantacion
                  ? `Plantado en ${parcela.fecha_plantacion.slice(0, 4)}`
                  : 'Sin fecha de plantación'}{' '}
                · {tipo.corto} · {parcela.sistema_conduccion}
              </p>
              <p className="mt-1 font-medium">
                {formatearNumero(parcela.hectareas)} ha ·{' '}
                {formatearNumero(parcela.produccion_estimada_kg)} kg estimados
              </p>
            </div>

            <EtapaStepper parcela={parcela} onCambiar={onEtapa} />
          </li>
        )
      })}
    </ul>
  )
}
