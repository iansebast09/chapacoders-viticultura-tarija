import { Check, LoaderCircle, Save } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  SISTEMAS_CONDUCCION,
  TIPOS_VINEDO,
  VARIEDADES,
} from '../../lib/constantes.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import { hoyISO } from '../../utils/fechas.js'
import {
  COLORES_PARCELA,
  calcularCentroide,
  calcularHectareasPoligono,
  problemaDePoligono,
} from '../../utils/geoUtils.js'
import { etapaValida } from '../../utils/vinedo.js'
import Chips from '../Chips.jsx'
import CampoHectareas from './CampoHectareas.jsx'

// Crea una parcela (sin `parcela`) o edita una existente. Las parcelas
// antiguas sin terreno se editan sin redibujar su área.
export default function FormularioParcela({
  productorId,
  terreno,
  parcela,
  puntos,
  color,
  onColor,
  onGuardada,
  onCancelar,
}) {
  const [nombre, setNombre] = useState(parcela?.nombre ?? '')
  const [variedad, setVariedad] = useState(parcela?.variedad ?? VARIEDADES[0])
  const [produccion, setProduccion] = useState(
    parcela ? String(parcela.produccion_estimada_kg) : '',
  )
  const [fechaPlantacion, setFechaPlantacion] = useState(
    parcela?.fecha_plantacion ?? '',
  )
  const [tipo, setTipo] = useState(parcela?.tipo_vinedo ?? 'viejo')
  const [sistema, setSistema] = useState(
    parcela?.sistema_conduccion ?? 'Espaldera',
  )
  const [guardando, setGuardando] = useState(false)
  // El error se recuerda junto al área que lo produjo: si cambia, desaparece
  const [fallido, setFallido] = useState(null)
  const error = fallido?.puntos === puntos ? fallido.texto : ''
  const setError = (texto) => setFallido({ texto, puntos })

  const formulario = useRef(null)
  const conArea = Boolean(terreno)
  const areaCambiada = conArea && puntos !== parcela?.poligono

  // Al editar desde una tarjeta, el formulario puede estar fuera de pantalla
  useEffect(() => {
    if (parcela) {
      formulario.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [parcela])

  const guardar = async (evento) => {
    evento.preventDefault()
    let problema = ''
    if (!nombre.trim()) problema = 'Escribe el nombre de la parcela.'
    else if (fechaPlantacion > hoyISO())
      problema = 'La fecha de plantación no puede ser futura.'
    else if (areaCambiada || !parcela) problema = problemaDePoligono(puntos)
    if (problema) return setError(problema)

    setError('')
    setGuardando(true)

    const datos = {
      nombre: nombre.trim(),
      variedad,
      produccion_estimada_kg: Number(produccion),
      color,
      fecha_plantacion: fechaPlantacion || null,
      tipo_vinedo: tipo,
      sistema_conduccion: sistema,
    }
    // La etapa se avanza desde la tarjeta; aquí solo se ajusta si cambia el
    // tipo de viñedo, para no pisar un avance hecho con el formulario abierto.
    if (!parcela || tipo !== parcela.tipo_vinedo) {
      datos.etapa_actual = etapaValida(tipo, parcela?.etapa_actual)
    }
    if (areaCambiada) {
      const [lat, lng] = calcularCentroide(puntos)
      Object.assign(datos, {
        poligono: puntos,
        hectareas: calcularHectareasPoligono(puntos),
        lat,
        lng,
      })
    }

    const tabla = supabase.from('parcelas')
    const consulta = parcela
      ? tabla.update(datos).eq('id', parcela.id)
      : tabla.insert({
          ...datos,
          productor_id: productorId,
          terreno_id: terreno.id,
        })
    const { data, error: fallo } = await consulta.select().single()
    setGuardando(false)

    if (fallo) return setError(mensajeDeError(fallo))
    onGuardada(data)
  }

  return (
    <form
      ref={formulario}
      onSubmit={guardar}
      className="scroll-mt-20 space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div>
        <h3 className="text-lg font-semibold">
          {parcela ? 'Editar parcela' : 'Nueva parcela'}
        </h3>
        {conArea && (
          <p className="mt-1 text-sm text-stone-600">
            {parcela ? (
              'Para cambiar el área, usa «Limpiar área» y vuelve a marcarla.'
            ) : (
              <>
                Dibuja la porción de <strong>{terreno.nombre}</strong> que ocupa
                esta parcela.
              </>
            )}
          </p>
        )}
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

      <label className="block space-y-1">
        <span className="text-sm font-medium">Fecha de plantación</span>
        <input
          className="campo"
          type="date"
          value={fechaPlantacion}
          max={hoyISO()}
          onChange={(e) => setFechaPlantacion(e.target.value)}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Tipo de viñedo</span>
        <select
          className="campo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
        >
          {TIPOS_VINEDO.map(({ valor, etiqueta }) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
      </label>

      <Chips
        leyenda="Sistema de conducción"
        nombre="sistema"
        opciones={SISTEMAS_CONDUCCION}
        valor={sistema}
        onCambiar={setSistema}
      />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Color identificador</legend>
        <div className="flex flex-wrap gap-2">
          {COLORES_PARCELA.map((opcion) => (
            <label
              key={opcion}
              className="flex size-11 cursor-pointer items-center justify-center rounded-full ring-offset-2 has-checked:ring-2 has-checked:ring-stone-900 has-focus-visible:ring-2 has-focus-visible:ring-vino-500"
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

      {conArea && <CampoHectareas puntos={puntos} />}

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
          {parcela ? 'Guardar cambios' : 'Guardar parcela'}
        </button>
      </div>
    </form>
  )
}
