import { CalendarClock, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import {
  ESTADOS_TURNO,
  estiloDeTurno,
  formatearNumero,
} from '../../lib/constantes.js'
import {
  fechaLarga,
  hoyISO,
  partesDeFecha,
  sumarDias,
} from '../../utils/fechas.js'
import {
  agendaDelDia,
  datosDeBodega,
  describirLote,
  estadoDeTurno,
  porTurno,
  semanaDe,
} from '../../utils/vendimia.js'
import ModalTurno from './ModalTurno.jsx'

const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']

// Tira de la semana: cada día con su fecha y cuántos turnos tiene
function TiraDeDias({ fecha, turnos, onElegir }) {
  const hoy = hoyISO()
  const semana = semanaDe(fecha)
  const flecha = (dias, texto, Icono) => (
    <button
      type="button"
      onClick={() => onElegir(sumarDias(fecha, dias))}
      aria-label={texto}
      title={texto}
      className="boton-secundario shrink-0"
    >
      <Icono className="size-5" />
    </button>
  )

  return (
    <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          Semana del {fechaLarga(semana[0])} al {fechaLarga(semana[6])}
        </p>
        <div className="flex gap-2">
          {flecha(-7, 'Semana anterior', ChevronLeft)}
          <button
            type="button"
            className="boton-secundario"
            onClick={() => onElegir(hoy)}
          >
            Hoy
          </button>
          {flecha(7, 'Semana siguiente', ChevronRight)}
        </div>
      </div>
      <ol aria-label="Días de la semana" className="grid grid-cols-7 gap-1">
        {semana.map((dia, indice) => {
          const total = turnos.filter((t) => t.fecha_turno === dia).length
          const elegido = dia === fecha
          return (
            <li key={dia}>
              <button
                type="button"
                onClick={() => onElegir(dia)}
                aria-pressed={elegido}
                aria-current={dia === hoy ? 'date' : undefined}
                aria-label={`${DIAS[indice]} ${fechaLarga(dia)}: ${total} ${total === 1 ? 'turno' : 'turnos'}`}
                className={`flex w-full cursor-pointer flex-col items-center rounded-xl border-2 py-2 ${
                  elegido
                    ? 'border-vino-700 bg-vino-700 text-white'
                    : dia === hoy
                      ? 'border-vino-500 bg-vino-50'
                      : 'border-stone-200 hover:border-vino-200'
                }`}
              >
                <span className="text-xs uppercase">{DIAS[indice]}</span>
                <span className="text-lg leading-tight font-bold sm:text-xl">
                  {partesDeFecha(dia).dia}
                </span>
                <span
                  className={`mt-1 min-w-5 rounded-full px-1 text-xs font-semibold ${
                    total === 0
                      ? 'opacity-40'
                      : elegido
                        ? 'bg-white text-vino-800'
                        : 'bg-vino-700 text-white'
                  }`}
                >
                  {total}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function Tarjeta({ lote, onAbrir }) {
  const estado = estadoDeTurno(lote)
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={() => onAbrir(lote.id)}
        className={`block h-full w-full cursor-pointer rounded-xl border-l-4 border-current p-3 text-left shadow-sm transition hover:brightness-95 ${estiloDeTurno(estado)}`}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="font-mono font-bold">{lote.ficha_codigo}</span>
          <span className="text-xs font-semibold">
            {lote.hora_turno || 'Sin hora'}
          </span>
        </span>
        <span className="mt-1 block truncate text-sm font-semibold text-stone-900">
          {lote.vinedo}
        </span>
        <span className="block text-sm text-stone-700">
          {lote.variedad} · {formatearNumero(lote.cantidad_ofrecida_qq)} qq
        </span>
        <span className="mt-1 block text-xs font-semibold">{estado}</span>
      </button>
    </li>
  )
}

export default function FichasTurnos({
  bodegaId,
  oferta,
  mercado,
  fechaInicial,
  onPostulacion,
  onRecibir,
}) {
  const [fecha, setFecha] = useState(() => fechaInicial || hoyISO())
  const [abiertoId, setAbiertoId] = useState(null)

  const turnos = datosDeBodega(bodegaId, mercado).turnos.map((t) =>
    describirLote(t, oferta),
  )
  const { delDia, franjas, fuera } = agendaDelDia(turnos, fecha)
  // Aceptadas que aún no tienen día u hora
  const sinTurno = turnos
    .filter((t) => t.estado === 'aceptado' && (!t.fecha_turno || !t.hora_turno))
    .sort(porTurno)
  const abierto = turnos.find((t) => t.id === abiertoId)

  const tarjetas = (lista) => (
    <ul className="grid min-w-0 flex-1 content-start gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {lista.map((lote) => (
        <Tarjeta key={lote.id} lote={lote} onAbrir={setAbiertoId} />
      ))}
    </ul>
  )

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Fichas y turnos</h2>

      <TiraDeDias fecha={fecha} turnos={turnos} onElegir={setFecha} />

      <dl aria-label="Resumen del día" className="flex flex-wrap gap-2">
        {ESTADOS_TURNO.map((estado) => (
          <div
            key={estado}
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${estiloDeTurno(estado)}`}
          >
            <dt>{estado}</dt>
            <dd className="text-sm font-bold">
              {delDia.filter((t) => estadoDeTurno(t) === estado).length}
            </dd>
          </div>
        ))}
      </dl>

      {sinTurno.length > 0 && (
        <section
          aria-label="Fichas sin turno"
          className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3"
        >
          <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <CalendarClock className="size-4" />
            Sin turno asignado ({sinTurno.length})
          </h3>
          {tarjetas(sinTurno)}
        </section>
      )}

      <section
        aria-label="Agenda del día"
        className="rounded-2xl border border-stone-200 bg-white shadow-sm"
      >
        <h3 className="border-b border-stone-200 px-3 py-2 text-sm font-semibold">
          {fechaLarga(fecha)}
          {delDia.length === 0 && (
            <span className="font-normal text-stone-500"> · sin turnos</span>
          )}
        </h3>
        <ol>
          {franjas.map(({ hora, turnos: deLaHora }) => (
            <li
              key={hora}
              className="flex min-h-14 gap-3 border-b border-stone-100 px-3 py-2 last:border-0"
            >
              <span className="w-12 shrink-0 pt-1 text-sm font-semibold text-stone-500">
                {hora}
              </span>
              {tarjetas(deLaHora)}
            </li>
          ))}
        </ol>
        {fuera.length > 0 && (
          <div className="space-y-2 border-t border-stone-200 p-3">
            <h4 className="text-sm font-semibold">
              Fuera del horario de 08:00 a 17:00
            </h4>
            {tarjetas(fuera)}
          </div>
        )}
      </section>

      {abierto && (
        <ModalTurno
          key={abierto.id}
          lote={abierto}
          recepcion={mercado.recepciones.find(
            (r) => r.postulacion_id === abierto.id,
          )}
          onCambio={onPostulacion}
          onReprogramado={setFecha}
          onRecibir={onRecibir}
          onCerrar={() => setAbiertoId(null)}
        />
      )}
    </div>
  )
}
