import { ArrowRight, FileText } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useConsultas } from '../../hooks/useConsultas.js'
import { CATEGORIAS, GENERAL } from '../../lib/categorias.js'
import { formatearNumero } from '../../lib/constantes.js'
import { cargarBitacoraAutorizada } from '../../lib/consultas.js'
import { fechaLarga } from '../../utils/fechas.js'
import { reconstruir, trazar } from '../../utils/trazabilidad.js'
import { diaDe } from '../../utils/vendimia.js'
import { Cargando, ErrorDeCarga, Vacio } from '../Avisos.jsx'
import ListaActividades from '../ListaActividades.jsx'
import Modal from '../Modal.jsx'

// El historial se consulta solo al abrirlo, y solo con consentimiento
function HistorialDeCampo({ fila, postulacion, onCerrar }) {
  const cargar = useCallback(
    () => cargarBitacoraAutorizada(postulacion),
    [postulacion],
  )
  const { datos, error, cargando, recargar } = useConsultas(cargar)
  const dia = diaDe(fila.recepcion)
  // Solo lo ocurrido hasta que la uva llegó a la bodega
  const previas = (datos ?? []).filter((a) => a.fecha <= dia)

  return (
    <Modal
      titulo="Resumen de bitácora"
      subtitulo={`${fila.vinedo} · ${fila.parcela} · ${fila.recepcion.codigo_papeleta}`}
      onCerrar={onCerrar}
      ancho="sm:max-w-2xl"
    >
      {cargando ? (
        <Cargando texto="Cargando historial autorizado…" />
      ) : !datos ? (
        <ErrorDeCarga mensaje={error} onReintentar={recargar} />
      ) : (
        <div className="space-y-4">
          <ul className="flex flex-wrap gap-2" aria-label="Resumen de actividades">
            {Object.entries(CATEGORIAS).map(([clave, { corto, estilo }]) => (
              <li
                key={clave}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${estilo}`}
              >
                {corto}: {previas.filter((a) => a.categoria === clave).length}
              </li>
            ))}
          </ul>
          <p className="text-xs text-stone-500">
            Actividades registradas hasta el {fechaLarga(dia)}.
          </p>
          {previas.length === 0 ? (
            <Vacio>No hay actividades registradas.</Vacio>
          ) : (
            <ListaActividades
              actividades={previas}
              nombreDeLugar={(id) => (id === null ? GENERAL : fila.parcela)}
            />
          )}
        </div>
      )}
    </Modal>
  )
}

// Convocatoria → Ficha → Recepción → Tanque
function Cadena({ filas, tanque }) {
  const paso = (titulo, valor) => (
    <span className="block rounded-xl border border-stone-200 bg-stone-50 px-3 py-2">
      <span className="block text-xs text-stone-500">{titulo}</span>
      <span className="block text-sm font-semibold break-words">{valor}</span>
    </span>
  )
  const flecha = (
    <ArrowRight
      aria-hidden="true"
      className="mx-auto size-4 shrink-0 rotate-90 text-vino-700 md:rotate-0"
    />
  )

  return (
    <section aria-label="Cadena de trazabilidad" className="space-y-2">
      <h3 className="font-semibold">Cadena desde el origen</h3>
      <ol className="space-y-2">
        {filas.map((fila) => (
          <li
            key={fila.recepcion.id}
            className="flex flex-col gap-1 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center md:gap-2"
          >
            {paso('Convocatoria', fila.convocatoria)}
            {flecha}
            {paso('Postulación / Ficha', fila.ficha)}
            {flecha}
            {paso('Recepción en báscula', fila.recepcion.codigo_papeleta)}
            {flecha}
            {paso(
              'Tanque',
              fila.vieneDe
                ? `${tanque.codigo} (entró por ${fila.vieneDe})`
                : tanque.codigo,
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

function Recepciones({ filas, postulaciones }) {
  const [abierta, setAbierta] = useState(null)
  const autorizada = (recepcion) =>
    postulaciones.find(
      (p) => p.id === recepcion.postulacion_id && p.consentimiento_bitacora,
    )
  const filaAbierta = filas.find((f) => f.recepcion.id === abierta?.recepcion)

  return (
    <section aria-label="Recepciones del tanque" className="space-y-2">
      <h3 className="font-semibold">Recepciones que ingresaron</h3>
      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
        <table className="w-full min-w-[62rem] text-left text-sm">
          <thead className="bg-stone-50 text-stone-500">
            <tr>
              {['Convocatoria', 'Ficha', 'Recepción', 'Fecha', 'Viñedo / Parcela', 'Peso neto', '°Brix', '% en tanque', 'Bitácora'].map(
                (titulo) => (
                  <th key={titulo} scope="col" className="px-3 py-2 font-medium">
                    {titulo}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {filas.map((fila) => {
              const r = fila.recepcion
              const postulacion = autorizada(r)
              return (
                <tr key={r.id} className="border-t border-stone-100">
                  <td className="px-3 py-2">{fila.convocatoria}</td>
                  <td className="px-3 py-2 font-mono font-semibold">
                    {fila.ficha}
                  </td>
                  <td className="px-3 py-2">
                    <span className="font-mono font-semibold text-vino-800">
                      {r.codigo_papeleta}
                    </span>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {fechaLarga(diaDe(r))}
                  </td>
                  <td className="px-3 py-2">
                    {fila.vinedo}
                    <span className="block text-xs text-stone-500">
                      {fila.parcela}
                    </span>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {formatearNumero(r.peso_neto_kg)} kg
                    <span className="block text-xs text-stone-500">
                      {formatearNumero(r.quintales_netos)} qq
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    {formatearNumero(r.brix_medido)}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <strong>{formatearNumero(fila.participacion)}%</strong>
                    <span className="block text-xs text-stone-500">
                      {formatearNumero(fila.litros)} L
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      className="boton-secundario whitespace-nowrap"
                      disabled={!postulacion}
                      onClick={() =>
                        setAbierta({ recepcion: r.id, postulacion })
                      }
                      aria-label={`Ver bitácora de ${r.codigo_papeleta}`}
                    >
                      <FileText className="size-4" />
                      {postulacion ? 'Ver bitácora' : 'No autorizada'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {filaAbierta && (
        <HistorialDeCampo
          fila={filaAbierta}
          postulacion={abierta.postulacion}
          onCerrar={() => setAbierta(null)}
        />
      )}
    </section>
  )
}

export default function VistaTrazabilidad({ oferta, mercado, deposito }) {
  const [tanqueId, setTanqueId] = useState('')
  const { tanques, movimientos } = deposito
  const composicion = useMemo(
    () => reconstruir(movimientos).tanques,
    [movimientos],
  )
  const tanque = tanques.find((t) => t.id === tanqueId)
  const resultado =
    tanque &&
    trazar(composicion.get(tanque.id), {
      movimientos,
      recepciones: mercado.recepciones,
      ...oferta,
    })

  // Cada recepción con su convocatoria y su ficha
  const filas = (resultado?.origen ?? []).map((fila) => {
    const postulacion = mercado.postulaciones.find(
      (p) => p.id === fila.recepcion.postulacion_id,
    )
    const entrada = fila.recepcion.tanque_id
    return {
      ...fila,
      convocatoria:
        mercado.convocatorias.find((c) => c.id === postulacion?.convocatoria_id)
          ?.titulo ?? 'Sin convocatoria',
      ficha: postulacion?.ficha_codigo ?? '—',
      // Por si el vino llegó desde otro tanque
      vieneDe:
        entrada && entrada !== tanqueId
          ? tanques.find((t) => t.id === entrada)?.codigo
          : null,
    }
  })
  // Quintales que corresponden a lo que hay en el tanque de cada recepción
  const quintales = filas.reduce((suma, f) => {
    const total = Number(f.recepcion.litros_estimados)
    const fraccion = total > 0 ? Math.min(1, f.litros / total) : 0
    return suma + Number(f.recepcion.quintales_netos) * fraccion
  }, 0)

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Trazabilidad</h2>
        <p className="text-sm text-stone-600">
          Hacia atrás: ¿de dónde vino el contenido de cada tanque?
        </p>
      </div>

      <label className="block max-w-md space-y-1">
        <span className="text-sm font-medium">Tanque</span>
        <select
          className="campo"
          value={tanqueId}
          onChange={(e) => setTanqueId(e.target.value)}
        >
          <option value="">
            {tanques.length ? 'Elige un tanque…' : 'No hay tanques todavía'}
          </option>
          {tanques.map((t) => (
            <option key={t.id} value={t.id}>
              {t.codigo} · {t.variedad || 'Libre'} ·{' '}
              {formatearNumero(t.litros_actuales)} L
            </option>
          ))}
        </select>
      </label>

      {!tanque ? (
        <Vacio>Elige un tanque para ver su origen.</Vacio>
      ) : resultado.litros === 0 ? (
        <Vacio>El tanque {tanque.codigo} no tiene recepciones registradas.</Vacio>
      ) : (
        <>
          <section aria-label="Resumen del tanque" className="space-y-2">
            <h3 className="font-semibold">Resumen · Tanque {tanque.codigo}</h3>
            <dl className="grid grid-cols-2 gap-2 lg:grid-cols-5">
              {[
                ['Variedad', tanque.variedad || 'Libre'],
                ['Litros acumulados', `${formatearNumero(resultado.litros)} L`],
                ['Total', `${formatearNumero(quintales)} qq`],
                ['Recepciones', resultado.origen.length],
                ['Viñedos', resultado.vinedos],
              ].map(([etiqueta, valor]) => (
                <div
                  key={etiqueta}
                  className="rounded-xl border border-stone-200 bg-white p-3 first:col-span-2 lg:first:col-span-1"
                >
                  <dt className="text-xs text-stone-500">{etiqueta}</dt>
                  <dd className="text-lg font-bold break-words text-vino-900">
                    {valor}
                  </dd>
                </div>
              ))}
            </dl>
            {resultado.sinOrigen > 0.5 && (
              <p
                role="alert"
                className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900"
              >
                {formatearNumero(resultado.sinOrigen)} L no tienen una
                recepción de origen registrada.
              </p>
            )}
          </section>

          {filas.length > 0 && (
            <>
              <Cadena filas={filas} tanque={tanque} />
              <Recepciones
                key={tanque.id}
                filas={filas}
                postulaciones={mercado.postulaciones}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}
