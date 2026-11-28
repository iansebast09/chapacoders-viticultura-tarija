import { LoaderCircle, Send, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { formatearNumero } from '../../lib/constantes.js'
import { nombreDeParcela } from '../../lib/categorias.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import { hoyISO } from '../../utils/fechas.js'
import { aQuintales } from '../../utils/comercio.js'
import { carenciaEnFecha } from '../../utils/vinedo.js'
import { BadgeCarencia } from '../Avisos.jsx'
import Modal from '../Modal.jsx'

export default function PostularModal({
  convocatoria,
  bodega,
  productorId,
  parcelas,
  terrenos,
  actividades,
  postulaciones,
  onPostulada,
  onCerrar,
}) {
  const [parcelaId, setParcelaId] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [consiente, setConsiente] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  // Solo las parcelas de la variedad que pide la bodega
  const compatibles = parcelas.filter(
    (p) => p.variedad === convocatoria.variedad,
  )
  const yaPostuladas = new Set(
    postulaciones
      .filter(
        (p) => p.convocatoria_id === convocatoria.id && p.estado !== 'rechazado',
      )
      .map((p) => p.parcela_id),
  )

  const enviar = async (evento) => {
    evento.preventDefault()
    if (!parcelaId) return setError('Elige la parcela que vas a ofrecer.')
    if (!(Number(cantidad) > 0))
      return setError('Escribe cuántos quintales ofreces.')
    if (!consiente)
      return setError('Para postular debes autorizar la revisión de la bitácora.')

    setError('')
    setGuardando(true)
    const { error: fallo } = await supabase.from('postulaciones').insert({
      convocatoria_id: convocatoria.id,
      productor_id: productorId,
      parcela_id: parcelaId,
      cantidad_ofrecida_qq: Number(cantidad),
      consentimiento_bitacora: true,
    })
    setGuardando(false)

    if (fallo) return setError(mensajeDeError(fallo))
    onPostulada()
  }

  return (
    <Modal
      titulo="Postular parcela"
      subtitulo={`${convocatoria.titulo} · ${bodega}`}
      onCerrar={onCerrar}
      bloqueado={guardando}
    >
      {compatibles.length === 0 ? (
        <p
          role="alert"
          className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"
        >
          <TriangleAlert className="size-5 shrink-0" />
          No tienes parcelas de {convocatoria.variedad}, que es la variedad que
          pide esta convocatoria.
        </p>
      ) : (
        <form onSubmit={enviar} noValidate className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">
              Tus parcelas de {convocatoria.variedad}
            </legend>
            {compatibles.map((parcela) => {
              const ocupada = yaPostuladas.has(parcela.id)
              return (
                <label
                  key={parcela.id}
                  className={`flex gap-3 rounded-xl border-2 border-stone-200 p-3 has-checked:border-vino-700 has-checked:bg-vino-50 ${
                    ocupada ? 'opacity-60' : 'cursor-pointer'
                  }`}
                >
                  <input
                    type="radio"
                    name="parcela"
                    className="mt-1 size-4 shrink-0 accent-vino-700"
                    checked={parcelaId === parcela.id}
                    disabled={ocupada}
                    onChange={() => {
                      setParcelaId(parcela.id)
                      setError('')
                    }}
                  />
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block text-sm font-semibold">
                      {nombreDeParcela(parcela.id, parcelas, terrenos)}
                    </span>
                    <span className="block text-xs text-stone-500">
                      Estimado:{' '}
                      {formatearNumero(
                        aQuintales(parcela.produccion_estimada_kg),
                      )}{' '}
                      qq
                      {ocupada && ' · Ya postulada a esta convocatoria'}
                    </span>
                    <BadgeCarencia
                      carencia={carenciaEnFecha(
                        parcela.id,
                        actividades,
                        hoyISO(),
                      )}
                    />
                  </span>
                </label>
              )
            })}
          </fieldset>

          <label className="block space-y-1">
            <span className="text-sm font-medium">Cantidad ofrecida (qq)</span>
            <input
              className="campo"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={cantidad}
              onChange={(e) => {
                setCantidad(e.target.value)
                setError('')
              }}
            />
          </label>

          <label className="flex cursor-pointer gap-3 rounded-xl border border-stone-300 bg-stone-50 p-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-5 shrink-0 accent-vino-700"
              checked={consiente}
              onChange={(e) => {
                setConsiente(e.target.checked)
                setError('')
              }}
            />
            <span>
              Autorizo a la bodega a revisar la bitácora completa y estado de
              carencia de esta parcela para evaluar mi postulación
            </span>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="boton-primario w-full py-3"
            disabled={guardando || !consiente}
          >
            {guardando ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
            Enviar postulación
          </button>
        </form>
      )}
    </Modal>
  )
}
