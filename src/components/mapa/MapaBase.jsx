import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import {
  CAPAS_MAPA,
  CENTRO_TARIJA,
  ZOOM_INICIAL,
} from '../../lib/constantes.js'

// Leaflet no detecta que su contenedor cambió (p. ej. al volver de otra
// pestaña): hay que avisarle.
function AjustarTamano() {
  const mapa = useMap()

  useEffect(() => {
    const contenedor = mapa.getContainer()
    const observador = new ResizeObserver(() => {
      if (contenedor.offsetWidth > 0) mapa.invalidateSize()
    })
    observador.observe(contenedor)
    return () => observador.disconnect()
  }, [mapa])

  return null
}

// Mapa común a toda la app: arranca en el Valle Central de Tarija
// con vista satelital híbrida y permite cambiar de capa.
// `controles` se dibuja encima del mapa, fuera de Leaflet, para que sus clics
// no lleguen al mapa (y no agreguen puntos al dibujar).
export default function MapaBase({ controles, children }) {
  const [capa, setCapa] = useState('satelite')

  return (
    <div className="relative isolate h-full w-full">
      <MapContainer
        center={CENTRO_TARIJA}
        zoom={ZOOM_INICIAL}
        maxZoom={20}
        className="h-full w-full"
      >
        <TileLayer key={capa} {...CAPAS_MAPA[capa]} />
        <AjustarTamano />
        {children}
      </MapContainer>

      <div
        role="group"
        aria-label="Tipo de mapa"
        className="absolute bottom-12 left-3 z-[1000] sm:bottom-6 flex gap-1 rounded-lg bg-white p-1 shadow-lg"
      >
        {Object.entries(CAPAS_MAPA).map(([clave, { nombre }]) => (
          <button
            key={clave}
            type="button"
            aria-pressed={capa === clave}
            onClick={() => setCapa(clave)}
            className={`min-h-11 cursor-pointer rounded-md px-3 text-xs font-semibold sm:min-h-9 ${
              capa === clave
                ? 'bg-vino-700 text-white'
                : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            {nombre}
          </button>
        ))}
      </div>

      {controles}
    </div>
  )
}
