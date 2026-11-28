import { Check, X } from 'lucide-react'
import { REQUISITOS_RECEPCION, formatearNumero } from '../lib/constantes.js'
import { fechaLarga, hoyISO } from '../utils/fechas.js'

// Comprobante de báscula, igual para la bodega y para el productor.
export default function Papeleta({ recepcion, bodega, vinedo, parcela, ficha }) {
  const filas = [
    ['Bodega', bodega],
    ['Viñedo', vinedo],
    ['Parcela', parcela],
    ['Ficha', ficha],
    ['Placa', recepcion.placa_vehiculo],
    ['Peso bruto', `${formatearNumero(recepcion.peso_bruto_kg)} kg`],
    ['Tara', `${formatearNumero(recepcion.peso_tara_kg)} kg`],
    ['Peso neto', `${formatearNumero(recepcion.peso_neto_kg)} kg`],
    ['Quintales netos', `${formatearNumero(recepcion.quintales_netos)} qq`],
    ['°Brix medido', formatearNumero(recepcion.brix_medido)],
    ['Estado sanitario', recepcion.estado_sanitario],
    ['Tanque destino', recepcion.tanque_destino || '—'],
  ].filter(([, valor]) => valor)

  return (
    <article className="rounded-xl border-2 border-dashed border-stone-300 bg-white p-4 text-sm">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 pb-2">
        <h4 className="font-mono text-base font-bold text-vino-800">
          {recepcion.codigo_papeleta}
        </h4>
        <time className="text-xs text-stone-500">
          {fechaLarga(hoyISO(new Date(recepcion.created_at)))}
        </time>
      </header>
      {recepcion.estado_sanitario === 'Rechazado' && (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-1.5 font-semibold text-red-800">
          Carga rechazada: no cuenta como uva recibida.
        </p>
      )}
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {filas.map(([etiqueta, valor]) => (
          <div key={etiqueta} className="contents">
            <dt className="text-stone-500">{etiqueta}</dt>
            <dd className="text-right font-medium break-words">{valor}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-3 space-y-1 border-t border-stone-200 pt-2 text-xs">
        {REQUISITOS_RECEPCION.map(({ clave, texto }) => {
          const cumple = Boolean(recepcion.requisitos?.[clave])
          const Icono = cumple ? Check : X
          return (
            <li key={clave} className="flex items-center gap-1.5">
              <Icono
                className={`size-3.5 shrink-0 ${cumple ? 'text-emerald-700' : 'text-red-600'}`}
              />
              {texto}
              <span className="sr-only">{cumple ? ': cumple' : ': no cumple'}</span>
            </li>
          )
        })}
      </ul>
    </article>
  )
}
