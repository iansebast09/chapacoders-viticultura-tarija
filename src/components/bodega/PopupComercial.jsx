import { Popup } from 'react-leaflet'
import { formatearNumero } from '../../lib/constantes.js'

// Único contenido que ve la bodega: datos comerciales de la oferta.
export default function PopupComercial({
  productor,
  ubicacion,
  variedad,
  hectareas,
  kg,
}) {
  const filas = [
    ['Terreno / Parcela', ubicacion],
    ['Variedad', variedad],
    ['Hectáreas', `${formatearNumero(hectareas)} ha`],
    ['Producción est.', `${formatearNumero(kg)} kg`],
  ]

  return (
    // El margen evita que el popup quede detrás del panel de resumen
    <Popup autoPanPaddingTopLeft={[16, 160]}>
      <div className="min-w-64">
        <p className="text-base font-semibold text-vino-800">
          {productor?.organizacion}
        </p>
        <p className="text-xs text-stone-500">Productor: {productor?.nombre}</p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-stone-200 pt-2 text-sm">
          {filas.map(([etiqueta, valor]) => (
            <div key={etiqueta} className="contents">
              <dt className="text-stone-500">{etiqueta}</dt>
              <dd className="text-right font-medium">{valor}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Popup>
  )
}
