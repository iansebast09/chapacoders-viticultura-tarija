import { LoaderCircle, Trash2, Undo2 } from 'lucide-react'
import { useEffect } from 'react'
import {
  CircleMarker,
  Polygon,
  Polyline,
  useMap,
  useMapEvents,
} from 'react-leaflet'

// Capa de dibujo: cada clic en el mapa agrega un vértice.
export function DibujoPoligono({ puntos, color, onAgregar }) {
  const mapa = useMap()

  // Dos clics seguidos no deben acercar el mapa mientras se dibuja
  useEffect(() => {
    mapa.doubleClickZoom.disable()
    return () => {
      mapa.doubleClickZoom.enable()
    }
  }, [mapa])

  useMapEvents({
    click: (evento) => {
      const { lat, lng } = evento.latlng.wrap()
      onAgregar([Number(lat.toFixed(6)), Number(lng.toFixed(6))])
    },
  })

  const trazo = { color: '#FFFFFF', weight: 3 }

  return (
    <>
      {puntos.length === 2 && (
        <Polyline positions={puntos} pathOptions={trazo} interactive={false} />
      )}
      {puntos.length >= 3 && (
        <Polygon
          positions={puntos}
          pathOptions={{ ...trazo, fillColor: color, fillOpacity: 0.45 }}
          interactive={false}
        />
      )}
      {puntos.map((punto, indice) => (
        <CircleMarker
          // La posición en la lista identifica al vértice
          key={indice}
          center={punto}
          radius={7}
          // Un clic sobre un vértice no agrega otro encima. Leaflet solo frena
          // el evento si el vértice lo escucha, aunque no haga nada con él.
          bubblingMouseEvents={false}
          eventHandlers={{ click: () => {} }}
          pathOptions={{
            color: '#FFFFFF',
            weight: 3,
            fillColor: color,
            fillOpacity: 1,
          }}
        />
      ))}
    </>
  )
}

// Botones flotantes que acompañan al dibujo.
export function BarraDibujo({
  totalPuntos,
  onDeshacer,
  onLimpiar,
  onUbicar,
  ubicando,
  errorUbicacion,
}) {
  return (
    <div className="pointer-events-none absolute top-3 right-3 left-14 z-[1000] flex flex-col items-end gap-2">
      <div className="pointer-events-auto flex flex-wrap justify-end gap-2">
        {onUbicar && (
          <button
            type="button"
            className="boton-secundario shadow-lg"
            onClick={onUbicar}
            disabled={ubicando}
          >
            {ubicando ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <span aria-hidden="true">📍</span>
            )}
            Usar mi ubicación actual
          </button>
        )}
        <button
          type="button"
          className="boton-secundario shadow-lg"
          onClick={onDeshacer}
          disabled={totalPuntos === 0}
        >
          <Undo2 className="size-4" />
          Deshacer punto
        </button>
        <button
          type="button"
          className="boton-secundario shadow-lg"
          onClick={onLimpiar}
          disabled={totalPuntos === 0}
        >
          <Trash2 className="size-4" />
          Limpiar área
        </button>
      </div>
      {errorUbicacion && (
        <p
          role="alert"
          className="pointer-events-auto max-w-sm rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 shadow-lg"
        >
          {errorUbicacion}
        </p>
      )}
    </div>
  )
}
