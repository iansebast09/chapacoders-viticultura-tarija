import { CalendarCheck, LoaderCircle, TriangleAlert } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useConsultas } from '../../hooks/useConsultas.js'
import { GENERAL } from '../../lib/categorias.js'
import { TIPOS_VINEDO, formatearNumero } from '../../lib/constantes.js'
import { cargarBitacoraAutorizada, pedir } from '../../lib/consultas.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import { fechaLarga, hoyISO } from '../../utils/fechas.js'
import { carenciaEnFecha, etapaValida } from '../../utils/vinedo.js'
import { BadgeCarencia, Cargando, ErrorDeCarga, Vacio } from '../Avisos.jsx'
import ListaActividades from '../ListaActividades.jsx'
import Modal from '../Modal.jsx'

function Decision({ postulacion, actividades, onDecidida, onOcupado }) {
  const [accion, setAccion] = useState(null) // 'aceptar' | 'rechazar'
  const [fecha, setFecha] = useState('')
  const [hora, setHora] = useState('')
  const [nota, setNota] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const carencia =
    fecha && carenciaEnFecha(postulacion.parcela_id, actividades, fecha)

  const decidir = async (cambios) => {
    setError('')
    setGuardando(true)
    onOcupado(true)
    // Solo cambia si sigue pendiente (por si ya se decidió en otro equipo)
    const { data, error: fallo } = await supabase
      .from('postulaciones')
      .update(cambios)
      .eq('id', postulacion.id)
      .eq('estado', 'postulado')
      .select()
      .single()
    setGuardando(false)
    onOcupado(false)

    if (fallo) return setError(mensajeDeError(fallo))
    onDecidida(data)
  }

  const aceptar = (evento) => {
    evento.preventDefault()
    if (!fecha || fecha < hoyISO())
      return setError('Elige una fecha de entrega de hoy en adelante.')
    if (!hora) return setError('Elige la hora de entrega.')
    decidir({ estado: 'aceptado', fecha_turno: fecha, hora_turno: hora })
  }

  const rechazar = (evento) => {
    evento.preventDefault()
    decidir({ estado: 'rechazado', nota_bodega: nota.trim() || null })
  }

  const botones = (texto, estilo) => (
    <div className="flex gap-3">
      <button
        type="button"
        className="boton-secundario"
        disabled={guardando}
        onClick={() => {
          setAccion(null)
          setError('')
        }}
      >
        Volver
      </button>
      <button type="submit" className={`${estilo} flex-1`} disabled={guardando}>
        {guardando && <LoaderCircle className="size-4 animate-spin" />}
        {texto}
      </button>
    </div>
  )

  return (
    <div className="space-y-3 border-t border-stone-200 pt-4">
      {!accion && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            className="boton-primario flex-1"
            onClick={() => setAccion('aceptar')}
          >
            <CalendarCheck className="size-4" />
            Aceptar y Asignar Turno
          </button>
          <button
            type="button"
            className="boton-secundario text-red-700"
            onClick={() => setAccion('rechazar')}
          >
            Rechazar
          </button>
        </div>
      )}

      {accion === 'aceptar' && (
        <form onSubmit={aceptar} noValidate className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-sm font-medium">Fecha de entrega</span>
              <input
                className="campo"
                type="date"
                min={hoyISO()}
                value={fecha}
                onChange={(e) => {
                  setFecha(e.target.value)
                  setError('')
                }}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium">Hora de entrega</span>
              <input
                className="campo"
                type="time"
                value={hora}
                onChange={(e) => {
                  setHora(e.target.value)
                  setError('')
                }}
              />
            </label>
          </div>
          {carencia && (
            <p
              role="alert"
              className="flex gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              <TriangleAlert className="size-5 shrink-0" />
              En la fecha elegida la parcela seguirá en carencia hasta el{' '}
              {fechaLarga(carencia.hasta)}. Elige una fecha posterior.
            </p>
          )}
          {botones('Confirmar turno', 'boton-primario')}
        </form>
      )}

      {accion === 'rechazar' && (
        <form onSubmit={rechazar} className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium">Observación (opcional)</span>
            <textarea
              className="campo"
              rows={2}
              maxLength={300}
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder="Ej. Se requiere mayor grado de azúcar"
            />
          </label>
          {botones('Confirmar rechazo', 'boton-primario')}
        </form>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  )
}

// Historial de la parcela postulada, visible solo con consentimiento.
export default function AnalisisBitacora({
  postulacion,
  convocatoria,
  vinedo,
  onDecidida,
  onCerrar,
}) {
  const cargar = useCallback(async () => {
    const [actividades, parcela] = await Promise.all([
      cargarBitacoraAutorizada(postulacion),
      pedir(
        supabase
          .from('parcelas')
          .select(
            'nombre, variedad, hectareas, fecha_plantacion, tipo_vinedo, sistema_conduccion, etapa_actual',
          )
          .eq('id', postulacion.parcela_id)
          .single(),
      ),
    ])
    return { actividades, parcela }
  }, [postulacion])
  const { datos, error, cargando, recargar } = useConsultas(cargar)
  const [ocupado, setOcupado] = useState(false)

  return (
    <Modal
      titulo="Análisis de bitácora"
      subtitulo={`${vinedo} · ${convocatoria.titulo}`}
      onCerrar={onCerrar}
      bloqueado={ocupado}
      ancho="sm:max-w-2xl"
    >
      {cargando ? (
        <Cargando texto="Cargando historial autorizado…" />
      ) : !datos || error ? (
        // Sin historial actualizado no se muestra estado ni se permite decidir
        <ErrorDeCarga mensaje={error} onReintentar={recargar} />
      ) : (
        <div className="space-y-4">
          <div className="space-y-1 text-sm">
            <p className="font-semibold">
              {datos.parcela.nombre} · {datos.parcela.variedad}
            </p>
            <p className="text-stone-600">
              {formatearNumero(datos.parcela.hectareas)} ha ·{' '}
              {datos.parcela.fecha_plantacion
                ? `Plantado en ${datos.parcela.fecha_plantacion.slice(0, 4)}`
                : 'Sin fecha de plantación'}{' '}
              ·{' '}
              {
                TIPOS_VINEDO.find((t) => t.valor === datos.parcela.tipo_vinedo)
                  ?.corto
              }{' '}
              · {datos.parcela.sistema_conduccion}
            </p>
            <p className="text-stone-600">
              Etapa:{' '}
              {etapaValida(
                datos.parcela.tipo_vinedo,
                datos.parcela.etapa_actual,
              )}{' '}
              · Ofrece {formatearNumero(postulacion.cantidad_ofrecida_qq)} qq ·
              °Brix mínimo pedido:{' '}
              {formatearNumero(convocatoria.brix_minimo)}
            </p>
          </div>

          <BadgeCarencia
            carencia={carenciaEnFecha(
              postulacion.parcela_id,
              datos.actividades,
              hoyISO(),
            )}
          />

          <section className="space-y-3">
            <h3 className="text-sm font-semibold">
              Historial ({datos.actividades.length})
            </h3>
            {datos.actividades.length === 0 ? (
              <Vacio>El productor no tiene actividades registradas.</Vacio>
            ) : (
              <ListaActividades
                actividades={datos.actividades}
                nombreDeLugar={(id) =>
                  id === null ? GENERAL : datos.parcela.nombre
                }
              />
            )}
          </section>

          {postulacion.estado === 'postulado' && (
            <Decision
              postulacion={postulacion}
              actividades={datos.actividades}
              onDecidida={onDecidida}
              onOcupado={setOcupado}
            />
          )}
        </div>
      )}
    </Modal>
  )
}
