import { useCallback, useEffect, useState } from 'react'
import { mensajeDeError } from '../lib/errores.js'
import { supabase } from '../lib/supabase.js'

const VACIO = { terrenos: [], parcelas: [], actividades: [] }

// Carga todo lo del productor y permite reflejar los cambios sin recargar.
export function useDatosProductor(productorId) {
  const [datos, setDatos] = useState(VACIO)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    const consultar = (tabla, ordenarPor = 'created_at') =>
      supabase
        .from(tabla)
        .select('*')
        .eq('productor_id', productorId)
        .order(ordenarPor, { ascending: false })

    Promise.all([
      consultar('terrenos'),
      consultar('parcelas'),
      consultar('bitacora_actividades', 'fecha'),
    ]).then((respuestas) => {
      if (!vigente) return
      const fallo = respuestas.find((r) => r.error)?.error
      if (fallo) setError(mensajeDeError(fallo))
      else {
        const [terrenos, parcelas, actividades] = respuestas.map((r) => r.data)
        setDatos({ terrenos, parcelas, actividades })
        setError('')
      }
      setCargando(false)
    })

    return () => {
      vigente = false
    }
  }, [productorId, intento])

  const recargar = useCallback(() => {
    setCargando(true)
    setIntento((n) => n + 1)
  }, [])

  const agregar = useCallback((coleccion, fila) => {
    setDatos((d) => ({
      ...d,
      // Una fila sincronizada puede haber llegado ya con la carga inicial
      [coleccion]: [fila, ...d[coleccion].filter((f) => f.id !== fila.id)],
    }))
  }, [])

  const reemplazar = useCallback((coleccion, fila) => {
    setDatos((d) => ({
      ...d,
      [coleccion]: d[coleccion].map((f) => (f.id === fila.id ? fila : f)),
    }))
  }, [])

  return { ...datos, cargando, error, recargar, agregar, reemplazar }
}
