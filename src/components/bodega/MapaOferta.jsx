import L from 'leaflet'
import { useEffect, useState } from 'react'
import {
  CircleMarker,
  Marker,
  Pane,
  Popup,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { ZOOM_INICIAL } from '../../lib/constantes.js'
import { esPoligonoValido } from '../../utils/geoUtils.js'
import { ContornoTerreno, PoligonoParcela } from '../mapa/Capas.jsx'
import MapaBase from '../mapa/MapaBase.jsx'
import PerfilVinedo from './PerfilVinedo.jsx'

// Por debajo de este zoom las parcelas miden pocos píxeles
const ZOOM_DETALLE = 15

function ObservadorDeZoom({ onCambiar }) {
  const mapa = useMapEvents({
    zoomend: () => onCambiar(mapa.getZoom()),
  })
  return null
}

// Vuela al viñedo elegido. Cada selección es un objeto nuevo, así que se puede
// volver a elegir el mismo, y refrescar los datos no mueve el mapa.
function Enfocar({ enfoque }) {
  const mapa = useMap()

  useEffect(() => {
    if (enfoque?.puntos.length && mapa.getContainer().offsetWidth > 0) {
      mapa.flyToBounds(L.latLngBounds(enfoque.puntos), {
        padding: [60, 60],
        maxZoom: 17,
        duration: 1.2,
      })
    }
  }, [mapa, enfoque])

  return null
}

export default function MapaOferta({
  vinedos,
  terrenos,
  parcelas,
  enfoque,
  onSeleccionar,
}) {
  const [zoom, setZoom] = useState(ZOOM_INICIAL)
  const alejado = zoom < ZOOM_DETALLE
  const vinedoDe = new Map(vinedos.map((v) => [v.id, v]))

  // Terrenos, parcelas y pines muestran el mismo perfil del viñedo
  const popup = (productorId) => {
    const vinedo = vinedoDe.get(productorId)
    return (
      vinedo && (
        <Popup>
          <div className="min-w-52">
            <PerfilVinedo vinedo={vinedo} />
          </div>
        </Popup>
      )
    )
  }

  return (
    <MapaBase>
      <ObservadorDeZoom onCambiar={setZoom} />
      <Enfocar enfoque={enfoque} />

      {/* Los terrenos van debajo para que sus parcelas reciban el clic */}
      <Pane name="terrenos" style={{ zIndex: 390 }}>
        {terrenos.map((terreno) => (
          <ContornoTerreno key={terreno.id} poligono={terreno.poligono}>
            {popup(terreno.productor_id)}
          </ContornoTerreno>
        ))}
      </Pane>

      {parcelas.map((parcela) =>
        esPoligonoValido(parcela.poligono) ? (
          <PoligonoParcela
            key={parcela.id}
            poligono={parcela.poligono}
            color={parcela.color}
          >
            {popup(parcela.productor_id)}
          </PoligonoParcela>
        ) : (
          <Marker
            key={parcela.id}
            position={[parcela.lat, parcela.lng]}
            title={vinedoDe.get(parcela.productor_id)?.organizacion}
          >
            {popup(parcela.productor_id)}
          </Marker>
        ),
      )}

      {/* Con el mapa alejado, un pin con nombre señala cada viñedo */}
      {alejado &&
        vinedos
          .filter((v) => v.posicion)
          .map((vinedo) => (
            <CircleMarker
              key={vinedo.id}
              center={vinedo.posicion}
              radius={9}
              pathOptions={{
                color: '#FFFFFF',
                weight: 3,
                fillColor: '#7a1f3d',
                fillOpacity: 1,
              }}
              eventHandlers={{
                click: () => onSeleccionar(vinedo.id, 'mapa'),
              }}
            >
              <Tooltip permanent direction="top" offset={[0, -10]}>
                <strong>{vinedo.organizacion}</strong>
              </Tooltip>
            </CircleMarker>
          ))}
    </MapaBase>
  )
}
