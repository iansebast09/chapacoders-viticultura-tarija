// Reduce una foto para guardarla dentro de la bitácora (y en la cola sin señal,
// que vive en localStorage y tiene poco espacio).
const LADO_MAXIMO = 900
const LARGO_MAXIMO = 250_000 // caracteres del DataURL, unos 180 KB

export async function comprimirFoto(archivo) {
  const direccion = URL.createObjectURL(archivo)
  try {
    const imagen = new Image()
    imagen.src = direccion
    await imagen.decode()

    let escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height))
    const lienzo = document.createElement('canvas')
    // Se baja calidad y tamaño hasta que quepa
    for (const calidad of [0.7, 0.55, 0.4, 0.3]) {
      lienzo.width = Math.max(1, Math.round(imagen.width * escala))
      lienzo.height = Math.max(1, Math.round(imagen.height * escala))
      const dibujo = lienzo.getContext('2d')
      // Fondo blanco: el JPEG no admite transparencias
      dibujo.fillStyle = '#fff'
      dibujo.fillRect(0, 0, lienzo.width, lienzo.height)
      dibujo.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
      const resultado = lienzo.toDataURL('image/jpeg', calidad)
      if (resultado.length <= LARGO_MAXIMO) return resultado
      escala *= 0.8
    }
    return null
  } finally {
    URL.revokeObjectURL(direccion)
  }
}
