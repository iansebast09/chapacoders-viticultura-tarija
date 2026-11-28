import { ArrowRight, LoaderCircle, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { mensajeDeError } from '../../lib/errores.js'
import { etapaValida, etapasDe } from '../../utils/vinedo.js'

// Etapa del ciclo: un clic avanza; tocar un tramo permite corregirla.
export default function EtapaStepper({ parcela, onCambiar }) {
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const etapas = etapasDe(parcela.tipo_vinedo)
  const actual = etapas.indexOf(
    etapaValida(parcela.tipo_vinedo, parcela.etapa_actual),
  )
  const esUltima = actual === etapas.length - 1
  // El viñedo en producción repite el ciclo cada año
  const siguiente = !esUltima
    ? etapas[actual + 1]
    : parcela.tipo_vinedo === 'nuevo'
      ? null
      : etapas[0]

  const cambiar = async (etapa) => {
    setError('')
    setGuardando(true)
    try {
      await onCambiar(parcela, etapa)
    } catch (fallo) {
      setError(mensajeDeError(fallo))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="space-y-1">
      <p className="text-xs text-stone-500">
        Etapa {actual + 1} de {etapas.length}
      </p>
      <p className="text-sm font-semibold" aria-live="polite">
        {etapas[actual]}
      </p>
      <ol className="flex gap-1" aria-label="Etapas del ciclo">
        {etapas.map((etapa, indice) => (
          <li key={etapa} className="flex-1">
            <button
              type="button"
              onClick={() => cambiar(etapa)}
              disabled={guardando || indice === actual}
              aria-current={indice === actual ? 'step' : undefined}
              aria-label={etapa}
              title={etapa}
              className="block min-h-11 w-full cursor-pointer disabled:cursor-default"
            >
              <span
                className={`block h-2 rounded-full ${
                  indice <= actual ? 'bg-vino-700' : 'bg-stone-200'
                }`}
              />
            </button>
          </li>
        ))}
      </ol>

      {siguiente && (
        <button
          type="button"
          className="boton-secundario w-full"
          onClick={() => cambiar(siguiente)}
          disabled={guardando}
        >
          {guardando ? (
            <LoaderCircle className="size-4 shrink-0 animate-spin" />
          ) : esUltima ? (
            <RotateCcw className="size-4 shrink-0" />
          ) : (
            <ArrowRight className="size-4 shrink-0" />
          )}
          {esUltima ? 'Nuevo ciclo' : 'Avanzar'}: {siguiente}
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
