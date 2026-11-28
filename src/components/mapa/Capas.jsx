import { CircleMarker, Polygon } from 'react-leaflet'

// Contorno del terreno padre: línea amarilla punteada sobre un borde oscuro,
// legible tanto en satélite como en el mapa de calles.
export function ContornoTerreno({ poligono, resaltado = true, children, ...resto }) {
  return (
    <>
      <Polygon
        positions={poligono}
        interactive={false}
        pathOptions={{
          color: '#1c1917',
          weight: resaltado ? 7 : 5,
          opacity: 0.55,
          fill: false,
        }}
      />
      <Polygon
        positions={poligono}
        pathOptions={{
          color: resaltado ? '#FDE047' : '#FFFFFF',
          weight: resaltado ? 3.5 : 2,
          dashArray: '8 8',
          fillColor: '#FDE047',
          fillOpacity: 0.06,
        }}
        {...resto}
      >
        {children}
      </Polygon>
    </>
  )
}

export function PoligonoParcela({ poligono, color, children, ...resto }) {
  return (
    <Polygon
      positions={poligono}
      pathOptions={{
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: color,
        fillOpacity: 0.6,
      }}
      {...resto}
    >
      {children}
    </Polygon>
  )
}

export function PuntoDeColor({ posicion, color, children }) {
  return (
    <CircleMarker
      center={posicion}
      radius={8}
      pathOptions={{
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: color,
        fillOpacity: 1,
      }}
    >
      {children}
    </CircleMarker>
  )
}
