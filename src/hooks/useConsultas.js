import { useCallback, useEffect, useState } from 'react'
import { mensajeDeError } from '../lib/errores.js'

const INICIAL = { datos: null, error: '', cargando: true }

// Ejecuta `cargar` (función estable) y repite en silencio cada `cadaMs` y al
// volver a la ventana, para ver lo que cambian otros usuarios.
export function useConsultas(cargar, cadaMs = 30_000) {
  const [estado, setEstado] = useState(INICIAL)
  const [pulso, setPulso] = useState(0)

  useEffect(() => {
    let vigente = true
    cargar().then(
      (datos) => {
        if (vigente) setEstado({ datos, error: '', cargando: false })
      },
      (fallo) => {
        // Si falla un refresco, se conserva lo que ya se mostraba
        if (vigente)
          setEstado((previo) => ({
            datos: previo.datos,
            error: mensajeDeError(fallo),
            cargando: false,
          }))
      },
    )
    return () => {
      vigente = false
    }
  }, [cargar, pulso])

  const recargar = useCallback(() => setPulso((n) => n + 1), [])

  const modificar = useCallback((cambio) => {
    setEstado((previo) =>
      previo.datos ? { ...previo, datos: cambio(previo.datos) } : previo,
    )
  }, [])

  useEffect(() => {
    const intervalo = setInterval(() => {
      if (!document.hidden) recargar()
    }, cadaMs)
    window.addEventListener('focus', recargar)
    return () => {
      clearInterval(intervalo)
      window.removeEventListener('focus', recargar)
    }
  }, [cadaMs, recargar])

  return { ...estado, recargar, modificar }
}
