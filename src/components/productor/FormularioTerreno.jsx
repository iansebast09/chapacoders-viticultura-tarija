import { LoaderCircle, Save } from 'lucide-react'
import { useState } from 'react'
import { ZONAS_SUGERIDAS } from '../../lib/constantes.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import {
  calcularCentroide,
  calcularHectareasPoligono,
  problemaDePoligono,
} from '../../utils/geoUtils.js'
import CampoHectareas from './CampoHectareas.jsx'

export default function FormularioTerreno({
  productorId,
  puntos,
  onGuardado,
  onCancelar,
}) {
  const [nombre, setNombre] = useState('')
  const [zona, setZona] = useState('')
  const [guardando, setGuardando] = useState(false)
  // El error se recuerda junto al área que lo produjo: si cambia, desaparece
  const [fallido, setFallido] = useState(null)
  const error = fallido?.puntos === puntos ? fallido.texto : ''
  const setError = (texto) => setFallido({ texto, puntos })

  const guardar = async (evento) => {
    evento.preventDefault()
    const problema = !nombre.trim()
      ? 'Escribe el nombre del terreno.'
      : problemaDePoligono(puntos)
    if (problema) return setError(problema)

    setError('')
    setGuardando(true)
    const [centroLat, centroLng] = calcularCentroide(puntos)
    const { data, error: fallo } = await supabase
      .from('terrenos')
      .insert({
        productor_id: productorId,
        nombre: nombre.trim(),
        zona: zona.trim() || null,
        poligono: puntos,
        hectareas_totales: calcularHectareasPoligono(puntos),
        centro_lat: centroLat,
        centro_lng: centroLng,
      })
      .select()
      .single()
    setGuardando(false)

    if (fallo) return setError(mensajeDeError(fallo))
    onGuardado(data)
  }

  return (
    <form
      onSubmit={guardar}
      className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
    >
      <div>
        <h3 className="text-lg font-semibold">Nuevo terreno</h3>
        <p className="mt-1 text-sm text-stone-600">
          Haz clic en el mapa para marcar, en orden, las esquinas de tu terreno.
        </p>
      </div>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Nombre del terreno</span>
        <input
          className="campo"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej. Finca El Valle"
          required
        />
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Zona / Comunidad</span>
        <input
          className="campo"
          value={zona}
          onChange={(e) => setZona(e.target.value)}
          placeholder="Ej. Uriondo"
          list="zonas-sugeridas"
        />
        <datalist id="zonas-sugeridas">
          {ZONAS_SUGERIDAS.map((sugerida) => (
            <option key={sugerida} value={sugerida} />
          ))}
        </datalist>
      </label>

      <CampoHectareas puntos={puntos} />

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          className="boton-secundario"
          onClick={onCancelar}
          disabled={guardando}
        >
          Cancelar
        </button>
        <button type="submit" className="boton-primario flex-1" disabled={guardando}>
          {guardando ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Guardar terreno
        </button>
      </div>
    </form>
  )
}
