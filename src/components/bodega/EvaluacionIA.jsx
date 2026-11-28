import { FlaskConical, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { evaluarProduccionBodega } from '../../lib/gemini.js'
import { CARGAS_QUIMICAS } from '../../utils/iaRespuestas.js'

const VERDE = 'bg-emerald-100 text-emerald-900'
const AMARILLO = 'bg-yellow-200 text-yellow-950'
const ROJO = 'bg-red-600 text-white'

const ESTILO_VEREDICTO = {
  Recomendado: VERDE,
  'Revisar con precaución': AMARILLO,
  'Alto riesgo': ROJO,
}
const ESTILO_CARGA = { Baja: VERDE, Moderada: AMARILLO, Alta: ROJO }

function Lista({ titulo, elementos }) {
  if (elementos.length === 0) return null
  return (
    <div>
      <h4 className="text-sm font-semibold">{titulo}</h4>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
        {elementos.map((elemento, indice) => (
          <li key={indice}>{elemento}</li>
        ))}
      </ul>
    </div>
  )
}

function Diagnostico({ evaluacion }) {
  return (
    <section
      aria-label="Diagnóstico de la IA"
      className="space-y-4 rounded-2xl border-2 border-vino-200 bg-white p-4"
    >
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-center">
          <span className="block text-4xl leading-none font-bold">
            {evaluacion.puntaje_calidad}
          </span>
          <span className="text-xs text-stone-500">calidad / 100</span>
        </p>
        <span
          className={`rounded-full px-4 py-2 text-sm font-bold ${ESTILO_VEREDICTO[evaluacion.veredicto]}`}
        >
          {evaluacion.veredicto}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-sm font-semibold">
          <FlaskConical className="size-4" />
          Carga química
        </span>
        <ul className="flex gap-1" aria-label="Nivel de carga química">
          {CARGAS_QUIMICAS.map((nivel) => {
            const actual = nivel === evaluacion.carga_quimica
            return (
              <li
                key={nivel}
                aria-current={actual ? 'true' : undefined}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  actual ? ESTILO_CARGA[nivel] : 'bg-stone-100 text-stone-400'
                }`}
              >
                {nivel}
              </li>
            )
          })}
        </ul>
      </div>

      <p className="text-sm">{evaluacion.resumen_ejecutivo}</p>
      <Lista titulo="Puntos fuertes" elementos={evaluacion.puntos_fuertes} />
      <Lista
        titulo="Alertas / Riesgos detectados"
        elementos={evaluacion.alertas_riesgo}
      />
      {evaluacion.recomendacion_bodega && (
        <div className="rounded-xl bg-vino-50 p-3">
          <h4 className="text-sm font-semibold text-vino-900">
            Recomendación para la bodega
          </h4>
          <p className="mt-1 text-sm">{evaluacion.recomendacion_bodega}</p>
        </div>
      )}
      <p className="text-xs text-stone-500">
        Orientación generada por IA ({evaluacion.modelo}). La decisión es de la
        bodega.
      </p>
    </section>
  )
}

// Botón y panel de diagnóstico. Recibe lo mismo que `evaluarProduccionBodega`.
export default function EvaluacionIA(entrada) {
  const [evaluacion, setEvaluacion] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const montado = useRef(true)

  // No se actualiza nada si la ventana se cerró antes de la respuesta
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
    }
  }, [])

  const analizar = async () => {
    setError('')
    setEvaluacion(null)
    setCargando(true)
    try {
      const resultado = await evaluarProduccionBodega(entrada)
      if (montado.current) setEvaluacion(resultado)
    } catch (fallo) {
      if (montado.current)
        setError(
          fallo.paraUsuario
            ? fallo.message
            : 'Ocurrió un problema con la IA. Inténtalo de nuevo.',
        )
    } finally {
      if (montado.current) setCargando(false)
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        className="boton-primario w-full py-3"
        onClick={analizar}
        disabled={cargando}
      >
        {cargando && <LoaderCircle className="size-4 animate-spin" />}
        {cargando ? 'Analizando la bitácora…' : '✨ Analizar producción con IA'}
      </button>
      <p className="text-xs text-stone-500">
        El historial autorizado de la parcela se envía a Google Gemini, sin
        nombres de personas.
      </p>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {evaluacion && <Diagnostico evaluacion={evaluacion} />}
    </div>
  )
}
