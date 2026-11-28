import { useEffect } from 'react'
import { CircleMarker, Marker, Tooltip, useMap } from 'react-leaflet'
import { esPoligonoValido } from '../../utils/geoUtils.js'
import { ContornoTerreno, PoligonoParcela, PuntoDeColor } from '../mapa/Capas.jsx'
import { BarraDibujo, DibujoPoligono } from '../mapa/Dibujo.jsx'
import MapaBase from '../mapa/MapaBase.jsx'

// Encuadra el terreno cada vez que cambia la selección
function Encuadre({ poligono }) {
  const mapa = useMap()

  useEffect(() => {
    if (poligono) {
      mapa.flyToBounds(poligono, { padding: [40, 40], maxZoom: 18, duration: 1 })
    }
  }, [mapa, poligono])

  return null
}

function VolarAUbicacion({ posicion }) {
  const mapa = useMap()

  useEffect(() => {
    if (!posicion) return
    // Con la pestaña oculta el mapa no tiene tamaño y no se puede animar
    if (mapa.getContainer().offsetWidth > 0) mapa.flyTo(posicion, 17)
    else mapa.setView(posicion, 17, { animate: false })
  }, [mapa, posicion])

  return null
}

const etiquetaParcela = (parcela) => (
  <Tooltip sticky>
    <strong>{parcela.nombre}</strong>
    <br />
    {parcela.variedad}
  </Tooltip>
)

export default function MapaProductor({
  terrenos,
  parcelas,
  seleccionado,
  dibujando,
  puntos,
  color,
  onAgregarPunto,
  onSeleccionar,
  ubicacion,
  barra,
}) {
  const parcelasDelTerreno = seleccionado
    ? parcelas.filter((p) => p.terreno_id === seleccionado.id)
    : []
  // Parcelas registradas antes de existir los terrenos: solo tienen un punto
  const parcelasSueltas = parcelas.filter((p) => !p.terreno_id)
  const verTodos = !seleccionado

  return (
    <MapaBase
      controles={dibujando && <BarraDibujo {...barra} totalPuntos={puntos.length} />}
    >
      <Encuadre poligono={seleccionado?.poligono} />
      <VolarAUbicacion posicion={ubicacion} />

      {verTodos &&
        terrenos.map((terreno) => {
          // Mientras se dibuja, los terrenos existentes son solo referencia
          const eventos = dibujando
            ? {}
            : { click: () => onSeleccionar(terreno.id) }
          return (
            <ContornoTerreno
              key={terreno.id}
              poligono={terreno.poligono}
              resaltado={false}
              eventHandlers={eventos}
            >
              <Tooltip sticky>{terreno.nombre}</Tooltip>
            </ContornoTerreno>
          )
        })}

      {/* Puntos para ubicar los terrenos aun con el mapa alejado */}
      {verTodos &&
        !dibujando &&
        terrenos.map((terreno) => (
          <CircleMarker
            key={terreno.id}
            center={[terreno.centro_lat, terreno.centro_lng]}
            radius={7}
            pathOptions={{
              color: '#1c1917',
              weight: 2,
              fillColor: '#FDE047',
              fillOpacity: 1,
            }}
            eventHandlers={{ click: () => onSeleccionar(terreno.id) }}
          >
            <Tooltip>{terreno.nombre}</Tooltip>
          </CircleMarker>
        ))}

      {verTodos &&
        parcelasSueltas.map((parcela) => (
          <Marker key={parcela.id} position={[parcela.lat, parcela.lng]}>
            {etiquetaParcela(parcela)}
          </Marker>
        ))}

      {seleccionado && <ContornoTerreno poligono={seleccionado.poligono} />}

      {parcelasDelTerreno.map((parcela) =>
        esPoligonoValido(parcela.poligono) ? (
          <PoligonoParcela
            key={parcela.id}
            poligono={parcela.poligono}
            color={parcela.color}
          >
            {etiquetaParcela(parcela)}
          </PoligonoParcela>
        ) : (
          <PuntoDeColor
            key={parcela.id}
            posicion={[parcela.lat, parcela.lng]}
            color={parcela.color}
          >
            {etiquetaParcela(parcela)}
          </PuntoDeColor>
        ),
      )}

      {ubicacion && (
        <CircleMarker
          center={ubicacion}
          radius={9}
          interactive={false}
          pathOptions={{
            color: '#FFFFFF',
            weight: 4,
            fillColor: '#0EA5E9',
            fillOpacity: 1,
          }}
        >
          <Tooltip permanent direction="top" offset={[0, -10]}>
            Estás aquí
          </Tooltip>
        </CircleMarker>
      )}

      {dibujando && (
        <DibujoPoligono puntos={puntos} color={color} onAgregar={onAgregarPunto} />
      )}
    </MapaBase>
  )
}
