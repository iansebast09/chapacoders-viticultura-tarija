import { useEffect, useRef } from 'react'
import { formatearNumero } from '../../lib/constantes.js'
import { Vacio } from '../Avisos.jsx'

// Perfil comercial agregado de cada viñedo. Nunca muestra datos de bitácora.
function TarjetaVinedo({ vinedo, activo, conHistorial, onSeleccionar }) {
  const tarjeta = useRef(null)

  // Al elegir un viñedo desde el mapa, su tarjeta se trae a la vista
  useEffect(() => {
    if (activo === 'mapa') {
      tarjeta.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [activo])

  return (
    <li ref={tarjeta}>
      <button
        type="button"
        onClick={() => onSeleccionar(vinedo.id)}
        aria-pressed={Boolean(activo)}
        className={`block w-full cursor-pointer space-y-2 rounded-2xl border-2 bg-white p-4 text-left shadow-sm transition-colors hover:border-vino-500 ${
          activo ? 'border-vino-700' : 'border-stone-200'
        }`}
      >
        <span className="block">
          <span className="block font-semibold">{vinedo.organizacion}</span>
          <span className="block text-sm text-stone-500">
            Productor: {vinedo.productor}
          </span>
        </span>
        <span className="flex flex-wrap gap-1.5">
          {vinedo.variedades.length === 0 ? (
            <span className="text-xs text-stone-400">Sin parcelas aún</span>
          ) : (
            vinedo.variedades.map((variedad) => (
              <span
                key={variedad}
                className="rounded-full bg-vino-100 px-2.5 py-0.5 text-xs font-medium text-vino-800"
              >
                {variedad}
              </span>
            ))
          )}
        </span>
        <span className="grid grid-cols-2 gap-2 text-sm">
          <span>
            <span className="block text-stone-500">Hectáreas</span>
            <span className="font-medium">
              {formatearNumero(vinedo.hectareas)} ha
            </span>
          </span>
          <span>
            <span className="block text-stone-500">Uva estimada</span>
            <span className="font-medium">
              {formatearNumero(vinedo.kg)} kg · {formatearNumero(vinedo.qq)} qq
            </span>
          </span>
        </span>
        {conHistorial && (
          <span className="block border-t border-stone-200 pt-2 text-xs text-stone-600">
            <span className="block">
              {vinedo.postulaciones}{' '}
              {vinedo.postulaciones === 1 ? 'postulación' : 'postulaciones'} ·{' '}
              {formatearNumero(vinedo.qqEntregados)} qq entregados
            </span>
            <span className="block">
              {vinedo.bodegas.length
                ? `Trabajó con: ${vinedo.bodegas.join(', ')}`
                : 'Sin entregas registradas'}
            </span>
          </span>
        )}
      </button>
    </li>
  )
}

export default function DirectorioVinedos({
  vinedos,
  seleccion,
  conHistorial,
  onSeleccionar,
}) {
  if (vinedos.length === 0) {
    return <Vacio>Todavía no hay viñedos registrados.</Vacio>
  }

  return (
    <ul className="space-y-3">
      {vinedos.map((vinedo) => (
        <TarjetaVinedo
          key={vinedo.id}
          vinedo={vinedo}
          activo={seleccion?.id === vinedo.id ? seleccion.origen : null}
          conHistorial={conHistorial}
          onSeleccionar={(id) => onSeleccionar(id, 'lista')}
        />
      ))}
    </ul>
  )
}
