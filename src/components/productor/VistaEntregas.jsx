import { CalendarClock, CircleCheck, Send } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useConsultas } from '../../hooks/useConsultas.js'
import { nombreDeParcela } from '../../lib/categorias.js'
import { formatearNumero } from '../../lib/constantes.js'
import { cargarEntregas } from '../../lib/consultas.js'
import { convocatoriaVigente } from '../../utils/comercio.js'
import { fechaLarga, hoyISO } from '../../utils/fechas.js'
import { Cargando, ErrorDeCarga, EstadoPostulacion, Vacio } from '../Avisos.jsx'
import Papeleta from '../Papeleta.jsx'
import PostularModal from './PostularModal.jsx'

// Pestaña "Convocatorias": oportunidades abiertas y seguimiento de entregas.
export default function VistaEntregas({
  productorId,
  organizacion,
  parcelas,
  terrenos,
  sinSincronizar,
}) {
  const cargar = useCallback(() => cargarEntregas(productorId), [productorId])
  const { datos, error, cargando, recargar } = useConsultas(cargar)
  const [postulando, setPostulando] = useState(null)
  const [enviada, setEnviada] = useState(false)

  if (cargando) return <Cargando texto="Cargando convocatorias…" />
  if (!datos) return <ErrorDeCarga mensaje={error} onReintentar={recargar} />

  const { convocatorias, postulaciones, recepciones, bodegas } = datos
  const nombreBodega = (id) =>
    bodegas.find((b) => b.id === id)?.organizacion ?? 'Bodega'
  const abiertas = convocatorias.filter((c) => convocatoriaVigente(c, hoyISO()))

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <h2 className="text-xl font-semibold">Convocatorias y Entregas</h2>

      {sinSincronizar > 0 && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Tienes actividades sin sincronizar: las bodegas todavía no las ven.
        </p>
      )}

      {enviada && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          <CircleCheck className="size-4 shrink-0" />
          Postulación enviada. La bodega revisará tu parcela.
        </p>
      )}

      <section className="space-y-3">
        <h3 className="font-semibold">Convocatorias Abiertas de Bodegas</h3>
        {abiertas.length === 0 ? (
          <Vacio>No hay convocatorias abiertas por ahora.</Vacio>
        ) : (
          <ul className="space-y-3">
            {abiertas.map((c) => (
              <li
                key={c.id}
                className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <p className="text-sm font-medium text-vino-700">
                    {nombreBodega(c.bodega_id)}
                  </p>
                  <h4 className="font-semibold">{c.titulo}</h4>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  {[
                    ['Variedad', c.variedad],
                    [
                      'Requiere',
                      `${formatearNumero(c.cantidad_requerida_qq)} qq`,
                    ],
                    ['°Brix mínimo', formatearNumero(c.brix_minimo)],
                    [
                      'Fecha límite',
                      c.fecha_limite ? fechaLarga(c.fecha_limite) : 'Sin límite',
                    ],
                  ].map(([etiqueta, valor]) => (
                    <div key={etiqueta}>
                      <dt className="text-stone-500">{etiqueta}</dt>
                      <dd className="font-medium">{valor}</dd>
                    </div>
                  ))}
                </dl>
                <button
                  type="button"
                  className="boton-primario w-full sm:w-auto"
                  onClick={() => {
                    setEnviada(false)
                    setPostulando(c)
                  }}
                >
                  <Send className="size-4" />
                  Postular parcela
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold">Mis Postulaciones y Papeletas</h3>
        {postulaciones.length === 0 ? (
          <Vacio>Aún no postulaste ninguna parcela.</Vacio>
        ) : (
          <ul className="space-y-3">
            {postulaciones.map((p) => {
              const convocatoria = convocatorias.find(
                (c) => c.id === p.convocatoria_id,
              )
              const recepcion = recepciones.find((r) => r.postulacion_id === p.id)
              const bodega = nombreBodega(convocatoria?.bodega_id)
              const parcela = nombreDeParcela(p.parcela_id, parcelas, terrenos)
              return (
                <li
                  key={p.id}
                  className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-semibold">{convocatoria?.titulo}</h4>
                      <p className="text-sm text-stone-600">
                        {bodega} · {parcela} ·{' '}
                        {formatearNumero(p.cantidad_ofrecida_qq)} qq ofrecidos
                      </p>
                    </div>
                    <EstadoPostulacion estado={p.estado} />
                  </div>

                  {p.estado === 'aceptado' && (
                    <p className="flex gap-2 rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
                      <CalendarClock className="size-5 shrink-0" />
                      <span>
                        Aceptado — Ficha <strong>{p.ficha_codigo}</strong>.
                        Entrega el{' '}
                        <strong>
                          {p.fecha_turno && fechaLarga(p.fecha_turno)} a las{' '}
                          {p.hora_turno}
                        </strong>
                        .
                      </span>
                    </p>
                  )}
                  {p.estado === 'rechazado' && p.nota_bodega && (
                    <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
                      Observación de la bodega: {p.nota_bodega}
                    </p>
                  )}
                  {p.estado === 'entregado' && recepcion && (
                    <Papeleta
                      recepcion={recepcion}
                      bodega={bodega}
                      vinedo={organizacion}
                      parcela={parcela}
                      ficha={p.ficha_codigo}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {postulando && (
        <PostularModal
          convocatoria={postulando}
          bodega={nombreBodega(postulando.bodega_id)}
          productorId={productorId}
          parcelas={parcelas}
          terrenos={terrenos}
          postulaciones={postulaciones}
          onPostulada={() => {
            setPostulando(null)
            setEnviada(true)
            recargar()
          }}
          onCerrar={() => setPostulando(null)}
        />
      )}
    </div>
  )
}
