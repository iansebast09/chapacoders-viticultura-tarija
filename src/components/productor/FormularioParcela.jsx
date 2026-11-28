import { Check, LoaderCircle, Save } from 'lucide-react'
import { useState } from 'react'
import { VARIEDADES } from '../../lib/constantes.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import {
  COLORES_PARCELA,
  calcularCentroide,
  calcularHectareasPoligono,
  problemaDePoligono,
} from '../../utils/geoUtils.js'
import CampoHectareas from './CampoHectareas.jsx'

export default function FormularioParcela({
  terreno,
  puntos,
  color,
  onColor,
  onGuardada,
  onCancelar,
}) {
  const [nombre, setNombre] = useState('')
  const [variedad, setVariedad] = useState(VARIEDADES[0])
  const [produccion, setProduccion] = useState('')
  const [guardando, setGuardando] = useState(false)
  // El error se recuerda junto al área que lo produjo: si cambia, desaparece
  const [fallido, setFallido] = useState(null)
  const error = fallido?.puntos === puntos ? fallido.texto : ''
  const setError = (texto) => setFallido({ texto, puntos })

  const guardar = async (evento) => {
    evento.preventDefault()
    const problema = !nombre.trim()
      ? 'Escribe el nombre de la parcela.'
      : problemaDePoligono(puntos)
    if (problema) return setError(problema)

    setError('')
    setGuardando(true)
    const [lat, lng] = calcularCentroide(puntos)
    const { data, error: fallo } = await supabase
      .from('parcelas')
      .insert({
        productor_id: terreno.productor_id,
        terreno_id: terreno.id,
        nombre: nombre.trim(),
        variedad,
        hectareas: calcularHectareasPoligono(puntos),
        produccion_estimada_kg: Number(produccion),
        poligono: puntos,
        color,
        lat,
        lng,
      })
      .select()
      .single()
    setGuardando(false)

    if (fallo) return setError(mensajeDeError(fallo))
    onGuardada(data)
  }

  return (
    <form
      onSubmit={guardar}
      className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
    >
      <div>
        <h3 className="text-lg font-semibold">Nueva parcela</h3>
        <p className="mt-1 text-sm text-stone-600">
          Dibuja la porción de <strong>{terreno.nombre}</strong> que ocupa esta
          parcela.
        </p>
      </div>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Nombre de la parcela</span>
        <input
          className="campo"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej. Parcela Norte A"
          required
        />
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Variedad de uva</span>
        <select
          className="campo"
          value={variedad}
          onChange={(e) => setVariedad(e.target.value)}
        >
          {VARIEDADES.map((opcion) => (
            <option key={opcion} value={opcion}>
              {opcion}
            </option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Color identificador</legend>
        <div className="flex flex-wrap gap-2">
          {COLORES_PARCELA.map((opcion) => (
            <label
              key={opcion}
              className="flex size-8 cursor-pointer items-center justify-center rounded-full ring-offset-2 has-checked:ring-2 has-checked:ring-stone-900 has-focus-visible:ring-2 has-focus-visible:ring-vino-500"
              style={{ backgroundColor: opcion }}
            >
              <input
                type="radio"
                name="color"
                value={opcion}
                checked={color === opcion}
                onChange={() => onColor(opcion)}
                aria-label={`Color ${opcion}`}
                className="sr-only"
              />
              {color === opcion && <Check className="size-4 text-white" />}
            </label>
          ))}
        </div>
      </fieldset>

      <CampoHectareas puntos={puntos} />

      <label className="block space-y-1">
        <span className="text-sm font-medium">Producción estimada (kg)</span>
        <input
          className="campo"
          type="number"
          value={produccion}
          onChange={(e) => setProduccion(e.target.value)}
          min="0"
          step="any"
          inputMode="decimal"
          required
        />
      </label>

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
          Guardar parcela
        </button>
      </div>
    </form>
  )
}
