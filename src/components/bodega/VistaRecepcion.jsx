import { ChevronRight, CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { formatearNumero } from '../../lib/constantes.js'
import { fechaLarga, hoyISO } from '../../utils/fechas.js'
import { describirLote, porTurno } from '../../utils/vendimia.js'
import { Vacio } from '../Avisos.jsx'
import Papeleta from '../Papeleta.jsx'
import FormularioRecepcion from './FormularioRecepcion.jsx'

export default function VistaRecepcion({
  bodegaId,
  bodega,
  convocatorias,
  postulaciones,
  recepciones,
  perfiles,
  parcelas,
  tanques,
  errorTanques,
  loteInicial,
  onCambio,
  onTanquesCambiados,
}) {
  // Se puede llegar con un lote ya elegido desde Fichas y turnos
  const [elegido, setElegido] = useState(() => {
    const lote = postulaciones.find(
      (p) => p.id === loteInicial && p.estado === 'aceptado',
    )
    return lote ? describirLote(lote, { perfiles, parcelas }) : null
  })
  const [emitida, setEmitida] = useState(null)

  const propias = new Map(
    convocatorias.filter((c) => c.bodega_id === bodegaId).map((c) => [c.id, c]),
  )
  const describir = (postulacion) =>
    describirLote(postulacion, { perfiles, parcelas })

  const pendientes = postulaciones
    .filter((p) => p.estado === 'aceptado' && propias.has(p.convocatoria_id))
    .sort(porTurno)
  const papeletas = recepciones.filter((r) => r.bodega_id === bodegaId)

  const resumen = (recepcion) => {
    const postulacion = postulaciones.find(
      (p) => p.id === recepcion.postulacion_id,
    )
    return { ...(postulacion && describir(postulacion)), recepcion }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {emitida && (
        <div className="space-y-2">
          <p
            role="status"
            className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          >
            <CircleCheck className="size-4 shrink-0" />
            Papeleta {emitida.codigo_papeleta} emitida.
          </p>
        </div>
      )}

      {elegido ? (
        <FormularioRecepcion
          key={elegido.id}
          lote={elegido}
          brixMinimo={Number(propias.get(elegido.convocatoria_id)?.brix_minimo)}
          bodegaId={bodegaId}
          tanques={tanques}
          errorTanques={errorTanques}
          onTanquesCreados={onTanquesCambiados}
          onRegistrada={(recepcion) => {
            setElegido(null)
            setEmitida(recepcion)
            onCambio()
            window.scrollTo({ top: 0 })
          }}
          onCancelar={() => setElegido(null)}
        />
      ) : (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Lotes listos para recibir</h2>
          {pendientes.length === 0 ? (
            <Vacio>
              No hay lotes pendientes. Acepta una postulación para asignar turno.
            </Vacio>
          ) : (
            <ul className="space-y-3">
              {pendientes.map((p) => {
                const lote = describir(p)
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setEmitida(null)
                        setElegido(lote)
                      }}
                      className="flex w-full cursor-pointer items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm hover:border-vino-500"
                    >
                      <span className="font-mono text-lg font-bold text-vino-800">
                        {p.ficha_codigo}
                      </span>
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="block font-semibold">
                          {lote.vinedo}
                        </span>
                        <span className="block text-stone-600">
                          {lote.parcela} · {lote.variedad} ·{' '}
                          {formatearNumero(p.cantidad_ofrecida_qq)} qq
                        </span>
                        <span className="block text-stone-600">
                          Turno:{' '}
                          {p.fecha_turno === hoyISO()
                            ? 'hoy'
                            : p.fecha_turno && fechaLarga(p.fecha_turno)}{' '}
                          · {p.hora_turno}
                        </span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-stone-400" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          Papeletas emitidas ({papeletas.length})
        </h2>
        {papeletas.length === 0 ? (
          <Vacio>Aún no emitiste papeletas.</Vacio>
        ) : (
          <ul className="space-y-2">
            {papeletas.map((r) => {
              const { vinedo, parcela, ficha_codigo } = resumen(r)
              return (
                <li key={r.id}>
                  <details
                    open={emitida?.id === r.id || undefined}
                    className="rounded-2xl border border-stone-200 bg-white shadow-sm"
                  >
                    <summary className="cursor-pointer p-4 text-sm">
                      <span className="font-mono font-bold text-vino-800">
                        {r.codigo_papeleta}
                      </span>{' '}
                      · {vinedo}
                      <span className="mt-1 block text-stone-600">
                        Neto {formatearNumero(r.peso_neto_kg)} kg ·{' '}
                        {formatearNumero(r.quintales_netos)} qq ·{' '}
                        {formatearNumero(r.brix_medido)} °Brix ·{' '}
                        {r.tanque_destino || 'Sin tanque'}
                        {r.estado_sanitario !== 'Sano' &&
                          ` · ${r.estado_sanitario}`}
                      </span>
                    </summary>
                    <div className="px-4 pb-4">
                      <Papeleta
                        recepcion={r}
                        bodega={bodega}
                        vinedo={vinedo}
                        parcela={parcela}
                        ficha={ficha_codigo}
                      />
                    </div>
                  </details>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
