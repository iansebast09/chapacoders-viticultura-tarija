import {
  CircleCheck,
  ClipboardCheck,
  LoaderCircle,
  Scale,
} from 'lucide-react'
import { useState } from 'react'
import {
  ESTADOS_TURNO,
  REQUISITOS_TURNO,
  estiloDeTurno,
  formatearNumero,
} from '../../lib/constantes.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import { fechaLarga, hoyISO } from '../../utils/fechas.js'
import { estadoDeTurno } from '../../utils/vendimia.js'
import Modal from '../Modal.jsx'
import EstadoTurno from './EstadoTurno.jsx'

// Cambia un lote solo si todavía está pendiente de entrega
async function actualizarLote(id, cambios) {
  const { data, error } = await supabase
    .from('postulaciones')
    .update(cambios)
    .eq('id', id)
    .eq('estado', 'aceptado')
    .select()
    .single()
  if (error) throw error
  return data
}

function Reprogramar({ lote, ocupado, onGuardar }) {
  const [fecha, setFecha] = useState(lote.fecha_turno ?? '')
  const [hora, setHora] = useState(lote.hora_turno ?? '')
  const [error, setError] = useState('')

  const enviar = (evento) => {
    evento.preventDefault()
    if (!fecha || fecha < hoyISO())
      return setError('Elige una fecha de hoy en adelante.')
    if (!hora) return setError('Elige la hora de entrega.')
    setError('')
    onGuardar(fecha, hora)
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Fecha del turno</span>
          <input
            className="campo"
            type="date"
            min={hoyISO()}
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Hora del turno</span>
          <input
            className="campo"
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button type="submit" className="boton-secundario w-full" disabled={ocupado}>
        Guardar turno
      </button>
    </form>
  )
}

// Detalle de una ficha del calendario
export default function ModalTurno({
  lote,
  recepcion,
  onCambio,
  onReprogramado,
  onRecibir,
  onCerrar,
}) {
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const sinTurno = !lote.fecha_turno || !lote.hora_turno
  const estado = estadoDeTurno(lote)
  const entregado = lote.estado === 'entregado'

  const guardar = async (cambios) => {
    setError('')
    setAviso('')
    setGuardando(true)
    try {
      onCambio(await actualizarLote(lote.id, cambios))
      return true
    } catch (fallo) {
      setError(mensajeDeError(fallo))
      onCambio(null)
      return false
    } finally {
      setGuardando(false)
    }
  }

  const reprogramar = async (fecha, hora) => {
    const guardado = await guardar({
      fecha_turno: fecha,
      hora_turno: hora,
      estado_turno: 'Pendiente',
    })
    if (!guardado) return
    onReprogramado(fecha)

    setAviso('Turno guardado.')
  }

  return (
    <Modal
      titulo={`Ficha ${lote.ficha_codigo}`}
      subtitulo={`${lote.vinedo} · ${lote.productor}`}
      onCerrar={onCerrar}
      bloqueado={guardando}
    >
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          {[
            ['Parcela', lote.parcela],
            ['Variedad', lote.variedad],
            ['Quintales', `${formatearNumero(lote.cantidad_ofrecida_qq)} qq`],
            [
              'Turno',
              sinTurno
                ? 'Sin asignar'
                : `${fechaLarga(lote.fecha_turno)} · ${lote.hora_turno}`,
            ],
          ].map(([etiqueta, valor]) => (
            <div key={etiqueta}>
              <dt className="text-stone-500">{etiqueta}</dt>
              <dd className="font-semibold">{valor}</dd>
            </div>
          ))}
        </dl>

        {entregado ? (
          <div className="space-y-2">
            <EstadoTurno estado={estado} />
            {recepcion && (
              <p className="text-sm text-stone-600">
                Recibido con la papeleta{' '}
                <strong>{recepcion.codigo_papeleta}</strong>:{' '}
                {formatearNumero(recepcion.quintales_netos)} qq netos.
              </p>
            )}
          </div>
        ) : (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">
                Estado del turno
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {/* «Entregado» solo se alcanza registrando el pesaje */}
                {ESTADOS_TURNO.filter((e) => e !== 'Entregado').map(
                  (opcion) => (
                    <button
                      key={opcion}
                      type="button"
                      aria-pressed={estado === opcion}
                      disabled={guardando}
                      onClick={() => guardar({ estado_turno: opcion })}
                      className={`min-h-11 cursor-pointer rounded-xl border-2 px-3 text-sm font-semibold ${estiloDeTurno(opcion)} ${
                        estado === opcion
                          ? 'border-current'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      {opcion}
                    </button>
                  ),
                )}
              </div>
            </fieldset>

            <button
              type="button"
              className="boton-primario w-full"
              onClick={() => onRecibir(lote.id)}
              disabled={guardando}
            >
              <Scale className="size-4" />
              Ir a Recepción y pesaje
            </button>

            <details open={sinTurno} className="rounded-xl bg-stone-50 p-3">
              <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold">
                {sinTurno ? 'Asignar turno' : 'Reprogramar fecha u hora'}
              </summary>
              <div className="mt-2">
                <Reprogramar
                  lote={lote}
                  ocupado={guardando}
                  onGuardar={reprogramar}
                />
              </div>
            </details>

            <div>
              <h3 className="text-sm font-semibold">
                Requisitos para la entrega
              </h3>
              <ul className="mt-1 space-y-1 text-sm">
                {REQUISITOS_TURNO.map((requisito) => (
                  <li key={requisito} className="flex gap-2">
                    <ClipboardCheck className="mt-0.5 size-4 shrink-0 text-vino-700" />
                    {requisito}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {guardando && (
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <LoaderCircle className="size-4 animate-spin" />
            Guardando…
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {aviso && (
          <p
            role="status"
            className="flex gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
          >
            <CircleCheck className="mt-0.5 size-4 shrink-0" />
            {aviso}
          </p>
        )}
      </div>
    </Modal>
  )
}
