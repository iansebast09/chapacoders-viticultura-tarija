import { useCallback, useEffect, useRef, useState } from 'react'
import { guardarActividad } from '../lib/actividades.js'
import { esErrorDeRed, mensajeDeError } from '../lib/errores.js'
import {
  anotarError,
  encolar as encolarRegistro,
  leerCola,
  quitarDeCola,
} from '../utils/offlineQueue.js'

// Estado de conexión, cola local y sincronización. `listo` indica que los datos
// ya se cargaron; `onSincronizada` recibe cada registro enviado.
export function useColaOffline(productorId, { listo, onSincronizada }) {
  const [enLinea, setEnLinea] = useState(() => navigator.onLine)
  const [simulado, setSimulado] = useState(false)
  const [cola, setCola] = useState(() => leerCola(productorId))
  const [sincronizando, setSincronizando] = useState(false)
  const simuladoRef = useRef(false)
  const ocupado = useRef(false)
  const avisar = useRef(onSincronizada)

  useEffect(() => {
    avisar.current = onSincronizada
  }, [onSincronizada])

  const refrescar = useCallback(
    () => setCola(leerCola(productorId)),
    [productorId],
  )

  const sincronizar = useCallback(async () => {
    const sinSenal = () => !navigator.onLine || simuladoRef.current
    if (ocupado.current || sinSenal()) return
    // Del más antiguo al más reciente
    const pendientes = leerCola(productorId).reverse()
    if (pendientes.length === 0) return

    ocupado.current = true
    setSincronizando(true)
    try {
      for (const registro of pendientes) {
        if (sinSenal()) break
        try {
          const actividad = await guardarActividad(registro)
          quitarDeCola(registro.id)
          avisar.current(actividad)
        } catch (fallo) {
          // Sin red se reintenta luego; otro error se anota en ese registro
          if (esErrorDeRed(fallo)) break
          anotarError(registro.id, mensajeDeError(fallo))
        }
        refrescar()
      }
    } finally {
      ocupado.current = false
      setSincronizando(false)
      refrescar()
    }
  }, [productorId, refrescar])

  useEffect(() => {
    const conectar = () => {
      setEnLinea(true)
      sincronizar()
    }
    const desconectar = () => setEnLinea(false)
    window.addEventListener('online', conectar)
    window.addEventListener('offline', desconectar)
    window.addEventListener('storage', refrescar)
    return () => {
      window.removeEventListener('online', conectar)
      window.removeEventListener('offline', desconectar)
      window.removeEventListener('storage', refrescar)
    }
  }, [sincronizar, refrescar])

  // Envía lo que quedó pendiente de una sesión anterior
  useEffect(() => {
    if (!listo) return
    const espera = setTimeout(sincronizar, 0)
    return () => clearTimeout(espera)
  }, [listo, sincronizar])

  const simular = (activo) => {
    simuladoRef.current = activo
    setSimulado(activo)
    if (!activo) sincronizar() // "vuelve la señal"
  }

  const encolar = (registro) => {
    encolarRegistro(registro)
    refrescar()
  }

  const descartar = (id) => {
    quitarDeCola(id)
    refrescar()
  }

  return {
    conectado: enLinea && !simulado,
    simulado,
    cola,
    sincronizando,
    sincronizar,
    simular,
    encolar,
    descartar,
  }
}
