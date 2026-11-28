import { CircleCheck, FileSearch, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { formatearNumero } from '../../lib/constantes.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import { convocatoriaVigente, qqRecibidos } from '../../utils/comercio.js'
import { fechaLarga, hoyISO } from '../../utils/fechas.js'
import { EstadoPostulacion, Vacio } from '../Avisos.jsx'
import AnalisisBitacora from './AnalisisBitacora.jsx'
import FormularioConvocatoria from './FormularioConvocatoria.jsx'

function Progreso({ recibidos, requeridos }) {
  const porcentaje = Math.min(100, Math.round((recibidos / requeridos) * 100))
  const texto = `${formatearNumero(recibidos)} / ${formatearNumero(requeridos)} qq recibidos`
  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-2 text-sm">
        <span className="font-medium">{texto}</span>
        <span className="text-stone-500">{porcentaje}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={texto}
        aria-valuenow={porcentaje}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-3 overflow-hidden rounded-full bg-stone-200"
      >
        <div
          className="h-full rounded-full bg-vino-700 transition-all"
          style={{ width: `${porcentaje}%` }}
        />
      </div>
    </div>
  )
}

export default function VistaConvocatorias({
  bodegaId,
  convocatorias,
  postulaciones,
  recepciones,
  perfiles,
  parcelas,
  onCambio,
  onPostulacion,
  onIrAFichas,
  onIrARecepcion,
}) {
  const [analizando, setAnalizando] = useState(null)
  const [decidida, setDecidida] = useState(null)
  const [error, setError] = useState('')
  const hoy = hoyISO()

  const propias = convocatorias.filter((c) => c.bodega_id === bodegaId)
  const activas = propias.filter((c) => c.estado === 'abierta')
  const cerradas = propias.filter((c) => c.estado !== 'abierta')

  const vinedoDe = (id) =>
    perfiles.find((p) => p.id === id)?.organizacion ?? 'Viñedo'

  const cambiarEstado = async (convocatoria, estado) => {
    setError('')
    const { error: fallo } = await supabase
      .from('convocatorias')
      .update({ estado })
      .eq('id', convocatoria.id)
    if (fallo) return setError(mensajeDeError(fallo))
    onCambio()
  }

  const tarjeta = (c) => {
    const recibidas = postulaciones.filter((p) => p.convocatoria_id === c.id)
    return (
      <li
        key={c.id}
        className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="font-semibold">{c.titulo}</h4>
            <p className="text-sm text-stone-600">
              {c.variedad} · °Brix mín. {formatearNumero(c.brix_minimo)}
              {c.fecha_limite && ` · Hasta ${fechaLarga(c.fecha_limite)}`}
              {c.estado === 'abierta' && !convocatoriaVigente(c, hoy) && (
                <strong className="text-red-700"> · Plazo vencido</strong>
              )}
            </p>
          </div>
          <button
            type="button"
            className="boton-secundario"
            onClick={() =>
              cambiarEstado(c, c.estado === 'abierta' ? 'cerrada' : 'abierta')
            }
          >
            {c.estado === 'abierta' ? 'Cerrar' : 'Reabrir'}
          </button>
        </div>

        <Progreso
          recibidos={qqRecibidos(c.id, postulaciones, recepciones)}
          requeridos={c.cantidad_requerida_qq}
        />

        <div className="space-y-2">
          <h5 className="text-sm font-semibold">
            Postulaciones recibidas ({recibidas.length})
          </h5>
          {recibidas.length === 0 ? (
            <p className="text-sm text-stone-500">Aún no hay postulaciones.</p>
          ) : (
            <ul className="space-y-2">
              {recibidas.map((p) => {
                const parcela = parcelas.find((x) => x.id === p.parcela_id)
                const autorizada =
                  p.consentimiento_bitacora && p.estado !== 'rechazado'
                return (
                  <li
                    key={p.id}
                    className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                        {vinedoDe(p.productor_id)}
                        <EstadoPostulacion estado={p.estado} />
                        {p.ficha_codigo && (
                          <span className="font-mono text-xs">
                            {p.ficha_codigo}
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-stone-600">
                        {parcela?.nombre} · {parcela?.variedad} ·{' '}
                        {formatearNumero(p.cantidad_ofrecida_qq)} qq ofrecidos
                      </p>
                      {autorizada && (
                        <p className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                          <ShieldCheck className="size-3.5" />
                          Bitácora autorizada
                        </p>
                      )}
                    </div>
                    {autorizada && (
                      <button
                        type="button"
                        className="boton-secundario"
                        onClick={() => {
                          setDecidida(null)
                          setAnalizando(p)
                        }}
                      >
                        <FileSearch className="size-4" />
                        Analizar Bitácora
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </li>
    )
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <FormularioConvocatoria bodegaId={bodegaId} onCreada={onCambio} />

      <div className="space-y-4">
        {decidida && (
          <div
            role="status"
            className="flex flex-wrap items-center gap-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          >
            <CircleCheck className="size-4 shrink-0" />
            {decidida.estado === 'aceptado' ? (
              <>
                Postulación aceptada con la ficha{' '}
                <strong>{decidida.ficha_codigo}</strong>.
                <button
                  type="button"
                  className="boton-secundario"
                  onClick={() => onIrAFichas(decidida.fecha_turno)}
                >
                  Ver en Fichas y turnos
                </button>
                <button
                  type="button"
                  className="boton-secundario"
                  onClick={onIrARecepcion}
                >
                  Ir a Recepción
                </button>
              </>
            ) : (
              'Postulación rechazada.'
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <section className="space-y-3">
          <h3 className="text-lg font-semibold">Convocatorias activas</h3>
          {activas.length === 0 ? (
            <Vacio>No tienes convocatorias activas.</Vacio>
          ) : (
            <ul className="space-y-3">{activas.map(tarjeta)}</ul>
          )}
        </section>

        {cerradas.length > 0 && (
          <details>
            <summary className="cursor-pointer font-semibold">
              Cerradas ({cerradas.length})
            </summary>
            <ul className="mt-3 space-y-3">{cerradas.map(tarjeta)}</ul>
          </details>
        )}
      </div>

      {analizando && (
        <AnalisisBitacora
          postulacion={analizando}
          convocatoria={propias.find((c) => c.id === analizando.convocatoria_id)}
          vinedo={vinedoDe(analizando.productor_id)}
          onDecidida={(postulacion) => {
            setAnalizando(null)
            setDecidida(postulacion)
            onPostulacion(postulacion)
          }}
          onCerrar={() => setAnalizando(null)}
        />
      )}
    </div>
  )
}
