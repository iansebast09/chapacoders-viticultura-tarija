// Funciones geográficas puras. Los puntos son arrays [lat, lng] en grados.

const RADIO_TIERRA_M = 6371008.8 // radio medio

const aRadianes = (grados) => (grados * Math.PI) / 180

export const COLORES_PARCELA = [
  '#722F37',
  '#2D5A27',
  '#D97706',
  '#2563EB',
  '#7C3AED',
  '#0891B2',
  '#BE185D',
]

// Área de un polígono sobre la esfera, en hectáreas con 2 decimales.
// El polígono se cierra solo: no hace falta repetir el primer punto.
export function calcularHectareasPoligono(puntos) {
  if (!Array.isArray(puntos) || puntos.length < 3) return 0

  const suma = puntos.reduce((total, [lat1, lng1], i) => {
    const [lat2, lng2] = puntos[(i + 1) % puntos.length]
    return (
      total +
      aRadianes(lng2 - lng1) *
        (2 + Math.sin(aRadianes(lat1)) + Math.sin(aRadianes(lat2)))
    )
  }, 0)

  const metrosCuadrados = Math.abs((suma * RADIO_TIERRA_M ** 2) / 2)
  return Math.round((metrosCuadrados / 10000) * 100) / 100
}

// Promedio de los vértices: sirve para centrar el mapa o ubicar etiquetas.
export function calcularCentroide(puntos) {
  if (!Array.isArray(puntos) || puntos.length === 0) return null

  const [lat, lng] = puntos.reduce(
    ([sumaLat, sumaLng], [a, b]) => [sumaLat + a, sumaLng + b],
    [0, 0],
  )
  return [
    Number((lat / puntos.length).toFixed(6)),
    Number((lng / puntos.length).toFixed(6)),
  ]
}

// Signo del giro a→b→c
const orientacion = (a, b, c) =>
  Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))

const seCortan = (a, b, c, d) =>
  orientacion(a, b, c) * orientacion(a, b, d) < 0 &&
  orientacion(c, d, a) * orientacion(c, d, b) < 0

// true si dos lados del polígono se cruzan (el área calculada sería errónea).
export function tieneLadosCruzados(puntos) {
  const n = puntos.length
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue // lados contiguos
      if (seCortan(puntos[i], puntos[i + 1], puntos[j], puntos[(j + 1) % n]))
        return true
    }
  }
  return false
}

// Devuelve el motivo por el que el área dibujada no se puede guardar, o ''.
export function problemaDePoligono(puntos) {
  if (puntos.length < 3) return 'Marca al menos 3 puntos en el mapa.'
  if (tieneLadosCruzados(puntos))
    return 'Los lados del área se cruzan. Marca los puntos en orden, siguiendo el borde.'
  if (calcularHectareasPoligono(puntos) <= 0)
    return 'El área es demasiado pequeña (menos de 0,01 ha).'
  return ''
}

export const esPoligonoValido = (poligono) =>
  Array.isArray(poligono) && poligono.length >= 3
