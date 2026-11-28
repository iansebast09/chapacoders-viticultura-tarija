import { useEffect, useState } from 'react'
import { Marker, Pane, useMapEvents } from 'react-leaflet'
import { ZOOM_INICIAL } from '../../lib/constantes.js'
import { esPoligonoValido } from '../../utils/geoUtils.js'
import { ContornoTerreno, PoligonoParcela, PuntoDeColor } from '../mapa/Capas.jsx'
import MapaBase from '../mapa/MapaBase.jsx'
import PopupComercial from './PopupComercial.jsx'

// Por debajo de este zoom una parcela mide pocos píxeles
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

export default function MapaOferta({ terrenos, parcelas, onVista }) {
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

      {/* Con el mapa alejado, un punto de color señala cada área */}
      {alejado &&
        parcelas
          .filter((p) => esPoligonoValido(p.poligono))
          .map((parcela) => (
            <PuntoDeColor
              key={parcela.id}
              posicion={[parcela.lat, parcela.lng]}
              color={parcela.color}
            >
              <PopupComercial {...datosDeParcela(parcela)} />
            </PuntoDeColor>
          ))}

      {alejado &&
        terrenos
          .filter((t) => !parcelas.some((p) => p.terreno_id === t.id))
          .map((terreno) => (
            <PuntoDeColor
              key={terreno.id}
              posicion={[terreno.centro_lat, terreno.centro_lng]}
              color="#EAB308"
            >
              <PopupComercial {...datosDeTerreno(terreno, parcelas)} />
            </PuntoDeColor>
          ))}
    </MapaBase>
  )
}
