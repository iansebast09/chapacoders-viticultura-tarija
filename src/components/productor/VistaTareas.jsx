import { CircleCheck, LoaderCircle, Plus, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { nombreDeParcela } from '../../lib/categorias.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import { fechaLarga, hoyISO } from '../../utils/fechas.js'
import { esTareaPendiente } from '../../utils/vinedo.js'

function Alertas({ alertas, parcelas, terrenos }) {
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">Alertas Activas (Carencias)</h3>
      {alertas.length === 0 ? (
        <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
          <CircleCheck className="size-5 shrink-0" />
          Ninguna parcela está en período de carencia.
        </p>
      ) : (
        <ul className="space-y-2">
          {alertas.map((alerta) => (
            <li
              key={alerta.parcelaId ?? 'general'}
              className="flex gap-3 rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-red-900"
            >
              <TriangleAlert className="size-6 shrink-0 text-red-600" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {nombreDeParcela(alerta.parcelaId, parcelas, terrenos)}
                </p>
                <p className="text-sm">
                  {alerta.producto} · No cosechar hasta el{' '}
                  {fechaLarga(alerta.hasta)}
                </p>
              </div>
              <p className="shrink-0 text-center">
                <span className="block text-2xl leading-none font-bold">
                  {alerta.dias}
                </span>
                <span className="text-xs">
                  {alerta.dias === 1 ? 'día' : 'días'}
                </span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function NuevaTarea({ productorId, parcelas, terrenos, onAgregar }) {
  const [titulo, setTitulo] = useState('')
  const [parcelaId, setParcelaId] = useState('')
  const [fechaLimite, setFechaLimite] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const guardar = async (evento) => {
    evento.preventDefault()
    if (!titulo.trim()) return setError('Escribe qué hay que hacer.')

    setError('')
    setGuardando(true)
    const { data, error: fallo } = await supabase
      .from('tareas_recordatorios')
      .insert({
        productor_id: productorId,
        parcela_id: parcelaId || null,
        titulo: titulo.trim(),
        tipo: 'tarea',
        fecha_limite: fechaLimite || null,
      })
      .select()
      .single()
    setGuardando(false)

    if (fallo) return setError(mensajeDeError(fallo))
    onAgregar('tareas', data)
    setTitulo('')
    setParcelaId('')
    setFechaLimite('')
  }

  return (
    <form onSubmit={guardar} className="space-y-2">
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <input
          className="campo col-span-2 sm:flex-1"
          aria-label="Título de la tarea"
          placeholder="Nueva tarea…"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
        <select
          className="campo sm:w-44"
          aria-label="Parcela de la tarea (opcional)"
          value={parcelaId}
          onChange={(e) => setParcelaId(e.target.value)}
        >
          <option value="">General</option>
          {parcelas.map((parcela) => (
            <option key={parcela.id} value={parcela.id}>
              {nombreDeParcela(parcela.id, parcelas, terrenos)}
            </option>
          ))}
        </select>
        <input
          className="campo sm:w-40"
          type="date"
          aria-label="Fecha límite (opcional)"
          value={fechaLimite}
          onChange={(e) => setFechaLimite(e.target.value)}
        />
        <button
          type="submit"
          className="boton-primario col-span-2"
          disabled={guardando}
        >
          {guardando ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          Agregar
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  )
}

export default function VistaTareas({
  productorId,
  tareas,
  alertas,
  parcelas,
  terrenos,
  onAgregar,
  onReemplazar,
}) {
  const [actualizando, setActualizando] = useState(null)
  const [error, setError] = useState('')
  const hoy = hoyISO()

  // Primero las de fecha más próxima; las sin fecha al final
  const pendientes = tareas
    .filter(esTareaPendiente)
    .sort((a, b) =>
      (a.fecha_limite ?? '9999').localeCompare(b.fecha_limite ?? '9999'),
    )
  const hechas = tareas.filter((t) => t.tipo !== 'carencia' && t.completada)

  const marcar = async (tarea, completada) => {
    setError('')
    setActualizando(tarea.id)
    const { data, error: fallo } = await supabase
      .from('tareas_recordatorios')
      .update({ completada })
      .eq('id', tarea.id)
      .select()
      .single()
    setActualizando(null)

    if (fallo) return setError(mensajeDeError(fallo))
    onReemplazar('tareas', data)
  }

  const fila = (tarea) => {
    const vencida =
      !tarea.completada && tarea.fecha_limite && tarea.fecha_limite < hoy
    return (
      <li key={tarea.id}>
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          {actualizando === tarea.id ? (
            <LoaderCircle className="mt-0.5 size-5 shrink-0 animate-spin text-vino-700" />
          ) : (
            <input
              type="checkbox"
              checked={Boolean(tarea.completada)}
              disabled={actualizando !== null}
              onChange={(e) => marcar(tarea, e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-vino-700"
            />
          )}
          <span className="min-w-0 flex-1">
            <span
              className={`block text-sm font-medium break-words ${
                tarea.completada ? 'text-stone-500 line-through' : ''
              }`}
            >
              {tarea.titulo}
            </span>
            <span
              className={`block text-xs ${vencida ? 'font-semibold text-red-700' : 'text-stone-500'}`}
            >
              {nombreDeParcela(tarea.parcela_id, parcelas, terrenos)}
              {tarea.fecha_limite &&
                ` · ${vencida ? 'Vencida el' : 'Para el'} ${fechaLarga(tarea.fecha_limite)}`}
            </span>
          </span>
        </label>
      </li>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h2 className="text-xl font-semibold">Tareas y Alertas</h2>

      <Alertas alertas={alertas} parcelas={parcelas} terrenos={terrenos} />

      <section className="space-y-3">
        <h3 className="font-semibold">Tareas Por Hacer ({pendientes.length})</h3>
        <NuevaTarea
          productorId={productorId}
          parcelas={parcelas}
          terrenos={terrenos}
          onAgregar={onAgregar}
        />
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {pendientes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-stone-300 p-4 text-center text-sm text-stone-500">
            No tienes tareas pendientes.
          </p>
        ) : (
          <ul className="space-y-2">{pendientes.map(fila)}</ul>
        )}
      </section>

      <details className="space-y-3">
        <summary className="cursor-pointer font-semibold">
          Tareas Hechas ({hechas.length})
        </summary>
        <ul className="mt-3 space-y-2">{hechas.map(fila)}</ul>
      </details>
    </div>
  )
}
