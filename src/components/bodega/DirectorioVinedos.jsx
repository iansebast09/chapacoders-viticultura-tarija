import { useEffect, useRef } from 'react'
import { Vacio } from '../Avisos.jsx'
import PerfilVinedo from './PerfilVinedo.jsx'

function TarjetaVinedo({ vinedo, activo, onSeleccionar }) {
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
        className={`block w-full cursor-pointer rounded-2xl border-2 bg-white p-4 text-left shadow-sm transition-colors hover:border-vino-500 ${
          activo ? 'border-vino-700' : 'border-stone-200'
        }`}
      >
        <PerfilVinedo vinedo={vinedo} />
      </button>
    </li>
  )
}

export default function DirectorioVinedos({
  vinedos,
  seleccion,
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
          onSeleccionar={(id) => onSeleccionar(id, 'lista')}
        />
      ))}
    </ul>
  )
}
