import L from 'leaflet'
import { useEffect, useState } from 'react'
import {
  CircleMarker,
  Marker,
  Pane,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { ZOOM_INICIAL } from '../../lib/constantes.js'
import { esPoligonoValido } from '../../utils/geoUtils.js'
import { ContornoTerreno, PoligonoParcela } from '../mapa/Capas.jsx'
import MapaBase from '../mapa/MapaBase.jsx'
import PopupComercial from './PopupComercial.jsx'

// Por debajo de este zoom las parcelas miden pocos píxeles
const ZOOM_DETALLE = 15

// Informa qué área del mapa se está viendo y a qué zoom.
function ObservadorDeVista({ onCambiar }) {
  const mapa = useMapEvents({
    moveend: () => onCambiar({ limites: mapa.getBounds(), zoom: mapa.getZoom() }),
    resize: () => onCambiar({ limites: mapa.getBounds(), zoom: mapa.getZoom() }),
  })

  useEffect(() => {
    onCambiar({ limites: mapa.getBounds(), zoom: mapa.getZoom() })
  }, [mapa, onCambiar])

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

function datosDeParcela(parcela) {
  return {
    productor: parcela.productor,
    ubicacion: [parcela.terreno?.nombre, parcela.nombre]
      .filter(Boolean)
      .join(' / '),
    variedad: parcela.variedad,
    hectareas: parcela.hectareas,
    kg: parcela.produccion_estimada_kg,
  }
}

function datosDeTerreno(terreno, parcelas) {
  const propias = parcelas.filter((p) => p.terreno_id === terreno.id)
  const variedades = [...new Set(propias.map((p) => p.variedad))]
  return {
    productor: terreno.productor,
    ubicacion: terreno.nombre,
    variedad: variedades.join(', ') || 'Sin parcelas registradas',
    hectareas: terreno.hectareas_totales,
    kg: propias.reduce((s, p) => s + Number(p.produccion_estimada_kg), 0),
  }
}

export default function MapaOferta({
  vinedos,
  terrenos,
  parcelas,
  enfoque,
  onVista,
  onSeleccionar,
}) {
  const [zoom, setZoom] = useState(ZOOM_INICIAL)
  const alejado = zoom < ZOOM_DETALLE

  // Estable entre renders para no volver a suscribir al observador
  const [cambiarVista] = useState(() => (vista) => {
    setZoom(vista.zoom)
    onVista(vista.limites)
  })

  return (
    <MapaBase>
      <ObservadorDeVista onCambiar={cambiarVista} />
      <Enfocar enfoque={enfoque} />

      {/* Los terrenos van debajo para que sus parcelas reciban el clic */}
      <Pane name="terrenos" style={{ zIndex: 390 }}>
        {terrenos.map((terreno) => (
          <ContornoTerreno key={terreno.id} poligono={terreno.poligono}>
            <PopupComercial {...datosDeTerreno(terreno, parcelas)} />
          </ContornoTerreno>
        ))}
      </Pane>

      {parcelas.map((parcela) => {
        const popup = <PopupComercial {...datosDeParcela(parcela)} />

        if (!esPoligonoValido(parcela.poligono)) {
          return (
            <Marker
              key={parcela.id}
              position={[parcela.lat, parcela.lng]}
              title={parcela.nombre}
            >
              {popup}
            </Marker>
          )
        }

        return (
          <PoligonoParcela
            key={parcela.id}
            poligono={parcela.poligono}
            color={parcela.color}
          >
            {popup}
          </PoligonoParcela>
        )
      })}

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
