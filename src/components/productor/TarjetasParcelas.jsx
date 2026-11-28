import { formatearNumero } from '../../lib/constantes.js'

export default function TarjetasParcelas({ parcelas }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {parcelas.map((parcela) => (
        <li
          key={parcela.id}
          className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-4 shrink-0 rounded-full ring-1 ring-stone-300"
              style={{ backgroundColor: parcela.color }}
            />
            <h4 className="truncate font-semibold">{parcela.nombre}</h4>
          </div>
          <p className="mt-1 text-sm text-vino-700">{parcela.variedad}</p>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="text-stone-500">Hectáreas</dt>
              <dd className="font-medium">
                {formatearNumero(parcela.hectareas)}
              </dd>
            </div>
            <div>
              <dt className="text-stone-500">Producción est.</dt>
              <dd className="font-medium">
                {formatearNumero(parcela.produccion_estimada_kg)} kg
              </dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  )
}
