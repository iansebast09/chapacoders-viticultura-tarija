import { ChevronLeft, LoaderCircle, Save, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CATEGORIAS, GENERAL, nombreDeParcela } from '../lib/categorias.js'
import { crearRegistro, guardarActividad } from '../lib/actividades.js'
import { esErrorDeRed, mensajeDeError } from '../lib/errores.js'
import { hoyISO } from '../utils/fechas.js'
import { prepararDetalles } from '../utils/vinedo.js'
import CamposActividad from './productor/CamposActividad.jsx'
import FormularioFumigacion from './productor/FormularioFumigacion.jsx'

const TITULOS = ['¿En qué parcela?', '¿Qué actividad?', 'Completa los datos']

export default function RegistrarActividadModal({
  productorId,
  parcelas,
  terrenos,
  sinConexion,
  onEncolar,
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

  const fumigacion = categoria === 'fumigacion'

  const guardar = async (evento) => {
    evento.preventDefault()
    if (!fecha || fecha > hoyISO())
      return setError('Elige una fecha de hoy o anterior.')
    const { detalles, error: problema } = prepararDetalles(categoria, campos)
    if (problema) return setError(problema)

    setError('')
    setGuardando(true)
    const registro = crearRegistro({
      productorId,
      parcelaId,
      categoria,
      fecha,
      detalles,
      observaciones,
    })

    // Sin señal el registro queda en el dispositivo para enviarlo después
    const dejarPendiente = () => {
      let sinFoto = false
      try {
        onEncolar(registro)
      } catch {
        // La foto es lo que más ocupa: antes de perder el registro, se omite
        try {
          if (!detalles.foto_receta) throw new Error('sin espacio')
          onEncolar({
            ...registro,
            detalles: { ...detalles, foto_receta: null },
          })
          sinFoto = true
        } catch {
          setGuardando(false)
          return setError(
            'No se pudo guardar en este dispositivo: revisa el espacio disponible.',
          )
        }
      }
      onRegistrada({ pendiente: true, sinFoto })
    }
    if (sinConexion) return dejarPendiente()

    let actividad
    try {
      actividad = await guardarActividad(registro)
    } catch (fallo) {
      if (esErrorDeRed(fallo)) return dejarPendiente()
      setGuardando(false)
      return setError(mensajeDeError(fallo))
    }

    onRegistrada({ actividad })
  }

  const cerrar = () => {
    if (!guardando) onCerrar()
  }

  const campoDeFecha = (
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
  )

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
            className="flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-stone-100"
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
          className="flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-stone-100"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="p-4">
        {paso === 1 && (
          <div className="flex flex-col gap-2">
            {[null, ...parcelas.map((p) => p.id)].map((id) => {
              const parcela = parcelas.find((p) => p.id === id)
              return (
                <button
                  key={id ?? 'general'}
                  type="button"
                  onClick={() => elegirParcela(id)}
                  className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border-2 border-stone-200 px-4 py-3 text-left text-sm font-semibold hover:border-vino-700 hover:bg-vino-50"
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

            {sinConexion && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Sin conexión: se guardará en este dispositivo y se enviará
                después.
              </p>
            )}

            {/* En la fumigación la fecha va al cierre, tras las observaciones */}
            {!fumigacion && campoDeFecha}

            {fumigacion ? (
              <FormularioFumigacion
                campos={campos}
                hectareas={Number(
                  parcelas.find((p) => p.id === parcelaId)?.hectareas ?? 0,
                )}
                onCambiar={cambiarCampo}
              />
            ) : (
              <CamposActividad
                categoria={categoria}
                campos={campos}
                onCambiar={cambiarCampo}
              />
            )}

            <label className="block space-y-1">
              <span className="text-sm font-medium">Observaciones (opcional)</span>
              <textarea
                className="campo"
                rows={2}
                value={observaciones}
                placeholder={
                  fumigacion ? 'Ej. manchas en hojas del sector norte' : undefined
                }
                onChange={(e) => setObservaciones(e.target.value)}
              />
            </label>

            {fumigacion && campoDeFecha}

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
              disabled={guardando || Boolean(campos.procesando_foto)}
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
