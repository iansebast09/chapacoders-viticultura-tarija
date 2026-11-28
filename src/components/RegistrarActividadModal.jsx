import { ChevronLeft, LoaderCircle, Save, TriangleAlert, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CATEGORIAS, GENERAL, nombreDeParcela } from '../lib/categorias.js'
import { mensajeDeError } from '../lib/errores.js'
import { supabase } from '../lib/supabase.js'
import { fechaLarga, hoyISO } from '../utils/fechas.js'
import { carenciaEnFecha, prepararDetalles } from '../utils/vinedo.js'
import CamposActividad from './productor/CamposActividad.jsx'

const TITULOS = ['¿En qué parcela?', '¿Qué actividad?', 'Completa los datos']

export default function RegistrarActividadModal({
  productorId,
  parcelas,
  terrenos,
  actividades,
  onRegistrada,
  onCerrar,
}) {
  const dialogo = useRef(null)
  const [paso, setPaso] = useState(1)
  const [parcelaId, setParcelaId] = useState(null) // null = todo el viñedo
  const [categoria, setCategoria] = useState('')
  const [fecha, setFecha] = useState(() => hoyISO())
  const [campos, setCampos] = useState({})
  const [observaciones, setObservaciones] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  // <dialog> modal: queda sobre el mapa, retiene el foco y se cierra con Esc
  useEffect(() => {
    const elemento = dialogo.current
    if (!elemento.open) elemento.showModal()
    return () => elemento.close()
  }, [])

  const cambiarCampo = (clave, valor) => {
    setCampos((actuales) => ({ ...actuales, [clave]: valor }))
    setError('')
  }

  const elegirParcela = (id) => {
    setParcelaId(id)
    setPaso(2)
  }

  const elegirCategoria = (clave) => {
    if (clave !== categoria) setCampos({})
    setCategoria(clave)
    setError('')
    setPaso(3)
  }

  // Aviso de trazabilidad: cosechar durante la carencia
  const hayCosecha = Number(campos.quintales) > 0 || Number(campos.cajas) > 0
  const carencia =
    categoria === 'cosecha' && hayCosecha && fecha
      ? carenciaEnFecha(parcelaId, actividades, fecha)
      : null

  const guardar = async (evento) => {
    evento.preventDefault()
    if (!fecha || fecha > hoyISO())
      return setError('Elige una fecha de hoy o anterior.')
    const { detalles, error: problema } = prepararDetalles(categoria, campos, fecha)
    if (problema) return setError(problema)

    setError('')
    setGuardando(true)
    const { data: actividad, error: fallo } = await supabase
      .from('bitacora_actividades')
      .insert({
        productor_id: productorId,
        parcela_id: parcelaId,
        categoria,
        fecha,
        detalles,
        observaciones: observaciones.trim() || null,
      })
      .select()
      .single()

    if (fallo) {
      setGuardando(false)
      return setError(mensajeDeError(fallo))
    }

    // La fumigación con carencia genera además su recordatorio
    let tarea = null
    let aviso = ''
    if (categoria === 'fumigacion' && detalles.carencia_dias > 0) {
      const lugar = nombreDeParcela(parcelaId, parcelas, terrenos)
      const respuesta = await supabase
        .from('tareas_recordatorios')
        .insert({
          productor_id: productorId,
          parcela_id: parcelaId,
          tipo: 'carencia',
          titulo: `Carencia: ${detalles.producto} en ${lugar}`,
          descripcion: `No cosechar hasta el ${fechaLarga(detalles.fecha_fin_carencia)}.`,
          fecha_limite: detalles.fecha_fin_carencia,
        })
        .select()
        .single()
      if (respuesta.error) {
        // La actividad ya quedó guardada: no se debe volver a registrar
        aviso = `Actividad guardada, pero no se creó el recordatorio: ${mensajeDeError(respuesta.error)}`
      } else tarea = respuesta.data
    }

    onRegistrada({ actividad, tarea, aviso })
  }

  const cerrar = () => {
    if (!guardando) onCerrar()
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="titulo-actividad"
      onCancel={(evento) => {
        evento.preventDefault()
        cerrar()
      }}
      onClose={() => {
        if (!dialogo.current?.open) onCerrar()
      }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-full overflow-y-auto rounded-t-2xl bg-white p-0 text-stone-900 shadow-2xl backdrop:bg-black/50 sm:m-auto sm:max-w-lg sm:rounded-2xl"
    >
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-stone-200 bg-white px-4 py-3">
        {paso > 1 && (
          <button
            type="button"
            onClick={() => {
              setError('')
              setPaso(paso - 1)
            }}
            disabled={guardando}
            aria-label="Volver al paso anterior"
            className="cursor-pointer rounded-lg p-2 hover:bg-stone-100"
          >
            <ChevronLeft className="size-5" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-stone-500">Paso {paso} de 3</p>
          <h2 id="titulo-actividad" className="font-semibold">
            {TITULOS[paso - 1]}
          </h2>
        </div>
        <button
          type="button"
          onClick={cerrar}
          disabled={guardando}
          aria-label="Cerrar"
          className="cursor-pointer rounded-lg p-2 hover:bg-stone-100"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="p-4">
        {paso === 1 && (
          <div className="flex flex-wrap gap-2">
            {[null, ...parcelas.map((p) => p.id)].map((id) => {
              const parcela = parcelas.find((p) => p.id === id)
              return (
                <button
                  key={id ?? 'general'}
                  type="button"
                  onClick={() => elegirParcela(id)}
                  className="flex cursor-pointer items-center gap-2 rounded-full border border-stone-300 px-4 py-3 text-left text-sm font-medium hover:border-vino-700 hover:bg-vino-50"
                >
                  {parcela && (
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: parcela.color }}
                    />
                  )}
                  {parcela ? nombreDeParcela(id, parcelas, terrenos) : GENERAL}
                </button>
              )
            })}
          </div>
        )}

        {paso === 2 && (
          <div className="space-y-3">
            <p className="text-sm text-stone-600">
              {nombreDeParcela(parcelaId, parcelas, terrenos)}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(CATEGORIAS).map(([clave, { titulo, Icono, estilo }]) => (
                <button
                  key={clave}
                  type="button"
                  onClick={() => elegirCategoria(clave)}
                  className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-stone-200 p-3 text-center text-sm font-semibold hover:border-vino-700"
                >
                  <span className={`rounded-full p-3 ${estilo}`}>
                    <Icono className="size-7" />
                  </span>
                  {titulo}
                </button>
              ))}
            </div>
          </div>
        )}

        {paso === 3 && (
          <form onSubmit={guardar} noValidate className="space-y-4">
            <p className="text-sm text-stone-600">
              <strong>{CATEGORIAS[categoria].titulo}</strong> ·{' '}
              {nombreDeParcela(parcelaId, parcelas, terrenos)}
            </p>

            <label className="block space-y-1">
              <span className="text-sm font-medium">
                {categoria === 'cosecha' ? 'Fecha de cosecha' : 'Fecha'}
              </span>
              <input
                className="campo"
                type="date"
                value={fecha}
                max={hoyISO()}
                onChange={(e) => {
                  setFecha(e.target.value)
                  setError('')
                }}
              />
            </label>

            <CamposActividad
              categoria={categoria}
              campos={campos}
              fecha={fecha}
              onCambiar={cambiarCampo}
            />

            <label className="block space-y-1">
              <span className="text-sm font-medium">Observaciones (opcional)</span>
              <textarea
                className="campo"
                rows={2}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
              />
            </label>

            {carencia && (
              <p
                role="alert"
                className="flex gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
              >
                <TriangleAlert className="size-5 shrink-0" />
                En esa fecha había carencia por {carencia.producto} hasta el{' '}
                {fechaLarga(carencia.hasta)}. Esta uva no debió cosecharse.
              </p>
            )}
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
              disabled={guardando}
            >
              {guardando ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Guardar actividad
            </button>
          </form>
        )}
      </div>
    </dialog>
  )
}
