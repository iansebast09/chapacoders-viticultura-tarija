import {
  ArrowLeft,
  CircleCheck,
  LoaderCircle,
  MapPin,
  Plus,
  Sprout,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Encabezado from '../components/Encabezado.jsx'
import FormularioParcela from '../components/productor/FormularioParcela.jsx'
import FormularioTerreno from '../components/productor/FormularioTerreno.jsx'
import ListaTerrenos from '../components/productor/ListaTerrenos.jsx'
import MapaProductor from '../components/productor/MapaProductor.jsx'
import TarjetasParcelas from '../components/productor/TarjetasParcelas.jsx'
import { useAuth } from '../context/useAuth.js'
import { contarParcelas, formatearNumero } from '../lib/constantes.js'
import { mensajeDeError } from '../lib/errores.js'
import { supabase } from '../lib/supabase.js'
import { COLORES_PARCELA } from '../utils/geoUtils.js'

const COLOR_TERRENO = '#EAB308'

// Primer color sin usar en el terreno; si se agotan, se repiten en orden
function colorDisponible(parcelas) {
  const usados = new Set(parcelas.map((p) => p.color))
  return (
    COLORES_PARCELA.find((color) => !usados.has(color)) ??
    COLORES_PARCELA[parcelas.length % COLORES_PARCELA.length]
  )
}

function mensajeDeUbicacion(error) {
  if (error.code === 1)
    return 'No diste permiso para usar tu ubicación. Actívalo en el navegador o busca tu terreno moviendo el mapa.'
  if (error.code === 3)
    return 'La ubicación tardó demasiado. Intenta de nuevo, de preferencia al aire libre.'
  return 'No pudimos obtener tu ubicación. Busca tu terreno moviendo el mapa.'
}

export default function ProductorDashboard() {
  const { perfil } = useAuth()
  const [terrenos, setTerrenos] = useState([])
  const [parcelas, setParcelas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [intento, setIntento] = useState(0)

  const [seleccionadoId, setSeleccionadoId] = useState(null)
  const [modo, setModo] = useState('ver') // 'ver' | 'terreno' | 'parcela'
  const [puntos, setPuntos] = useState([])
  const [colorParcela, setColorParcela] = useState(COLORES_PARCELA[0])
  const [exito, setExito] = useState('')

  const [ubicacion, setUbicacion] = useState(null)
  const [ubicando, setUbicando] = useState(false)
  const [errorUbicacion, setErrorUbicacion] = useState('')
  // Permite ignorar respuestas del GPS que llegan después de salir del dibujo
  const solicitudGps = useRef(0)

  useEffect(() => {
    let vigente = true
    const consultar = (tabla) =>
      supabase
        .from(tabla)
        .select('*')
        .eq('productor_id', perfil.id)
        .order('created_at', { ascending: false })

    Promise.all([consultar('terrenos'), consultar('parcelas')]).then(
      ([resTerrenos, resParcelas]) => {
        if (!vigente) return
        const fallo = resTerrenos.error ?? resParcelas.error
        if (fallo) setErrorCarga(mensajeDeError(fallo))
        else {
          setTerrenos(resTerrenos.data)
          setParcelas(resParcelas.data)
          setErrorCarga('')
        }
        setCargando(false)
      },
    )

    return () => {
      vigente = false
    }
  }, [perfil.id, intento])

  const seleccionado = terrenos.find((t) => t.id === seleccionadoId) ?? null
  const parcelasDelTerreno = parcelas.filter(
    (p) => p.terreno_id === seleccionadoId,
  )
  const parcelasSueltas = parcelas.filter((p) => !p.terreno_id)

  const cambiarModo = (nuevo) => {
    solicitudGps.current += 1
    setModo(nuevo)
    setPuntos([])
    setUbicacion(null)
    setUbicando(false)
    setErrorUbicacion('')
    setExito('')
  }

  const seleccionar = (id) => {
    cambiarModo('ver')
    setSeleccionadoId(id)
  }

  const nuevoTerreno = () => {
    setSeleccionadoId(null)
    cambiarModo('terreno')
  }

  const nuevaParcela = () => {
    cambiarModo('parcela')
    setColorParcela(colorDisponible(parcelasDelTerreno))
  }

  const terrenoGuardado = (terreno) => {
    setTerrenos((actuales) => [terreno, ...actuales])
    seleccionar(terreno.id)
    setExito(`Terreno "${terreno.nombre}" guardado. Ya puedes dividirlo en parcelas.`)
  }

  const parcelaGuardada = (parcela) => {
    setParcelas((actuales) => [parcela, ...actuales])
    cambiarModo('ver')
    setExito(`Parcela "${parcela.nombre}" guardada.`)
  }

  const usarMiUbicacion = () => {
    if (!navigator.geolocation) {
      setErrorUbicacion('Este navegador no permite obtener la ubicación.')
      return
    }
    const solicitud = ++solicitudGps.current
    setUbicando(true)
    setErrorUbicacion('')

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (solicitud !== solicitudGps.current) return
        setUbicacion([coords.latitude, coords.longitude])
        setUbicando(false)
      },
      (error) => {
        if (solicitud !== solicitudGps.current) return
        setErrorUbicacion(mensajeDeUbicacion(error))
        setUbicando(false)
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }

  const barra = {
    onDeshacer: () => setPuntos((actuales) => actuales.slice(0, -1)),
    onLimpiar: () => setPuntos([]),
    onUbicar: modo === 'terreno' ? usarMiUbicacion : undefined,
    ubicando,
    errorUbicacion,
  }

  const paso = modo === 'terreno' || !seleccionado ? 1 : 2

  return (
    <div className="min-h-dvh">
      <Encabezado titulo={perfil.nombre} subtitulo={perfil.organizacion}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
          <Sprout className="size-3.5" />
          Productor
        </span>
      </Encabezado>

      <main className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Mis Terrenos y Parcelas</h2>
          <ol className="flex gap-2 text-sm">
            {['Terrenos', 'Parcelas'].map((nombre, indice) => (
              <li
                key={nombre}
                aria-current={paso === indice + 1 ? 'step' : undefined}
                className={`rounded-full px-3 py-1 font-medium ${
                  paso === indice + 1
                    ? 'bg-vino-700 text-white'
                    : 'bg-stone-200 text-stone-600'
                }`}
              >
                {indice + 1}. {nombre}
              </li>
            ))}
          </ol>
        </div>

        {cargando ? (
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <LoaderCircle className="size-4 animate-spin" />
            Cargando tus terrenos…
          </p>
        ) : errorCarga ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {errorCarga}
            <button
              type="button"
              className="boton-secundario"
              onClick={() => {
                setCargando(true)
                setIntento((n) => n + 1)
              }}
            >
              Reintentar
            </button>
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <aside className="order-2 space-y-3 lg:order-1">
              {exito && (
                <p
                  role="status"
                  className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
                >
                  <CircleCheck className="mt-0.5 size-4 shrink-0" />
                  {exito}
                </p>
              )}

              {modo === 'terreno' ? (
                <FormularioTerreno
                  productorId={perfil.id}
                  puntos={puntos}
                  onGuardado={terrenoGuardado}
                  onCancelar={() => cambiarModo('ver')}
                />
              ) : modo === 'parcela' && seleccionado ? (
                <FormularioParcela
                  terreno={seleccionado}
                  puntos={puntos}
                  color={colorParcela}
                  onColor={setColorParcela}
                  onGuardada={parcelaGuardada}
                  onCancelar={() => cambiarModo('ver')}
                />
              ) : seleccionado ? (
                <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                  <button
                    type="button"
                    className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-vino-700 hover:underline"
                    onClick={() => seleccionar(null)}
                  >
                    <ArrowLeft className="size-4" />
                    Todos los terrenos
                  </button>
                  <div>
                    <h3 className="text-lg font-semibold">
                      {seleccionado.nombre}
                    </h3>
                    <p className="text-sm text-stone-500">
                      {seleccionado.zona || 'Sin zona'}
                    </p>
                    <p className="mt-1 text-sm">
                      {formatearNumero(seleccionado.hectareas_totales)} ha ·{' '}
                      {contarParcelas(parcelasDelTerreno.length)}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="boton-primario w-full"
                    onClick={nuevaParcela}
                  >
                    <Plus className="size-4 shrink-0" />
                    Dividir / Nueva Parcela en este terreno
                  </button>
                </div>
              ) : (
                <ListaTerrenos
                  terrenos={terrenos}
                  parcelas={parcelas}
                  onSeleccionar={seleccionar}
                  onNuevo={nuevoTerreno}
                />
              )}
            </aside>

            <div className="order-1 min-w-0 space-y-4 lg:order-2">
              {modo !== 'ver' && (
                <p className="flex items-center gap-2 text-sm text-stone-600">
                  <MapPin className="size-4 shrink-0 text-vino-700" />
                  Haz clic en el mapa para agregar cada esquina del área.
                </p>
              )}
              <div className="h-[28rem] overflow-hidden rounded-2xl border border-stone-200 shadow-sm lg:h-[36rem]">
                <MapaProductor
                  terrenos={terrenos}
                  parcelas={parcelas}
                  seleccionado={seleccionado}
                  modo={modo}
                  puntos={puntos}
                  color={modo === 'parcela' ? colorParcela : COLOR_TERRENO}
                  onAgregarPunto={(punto) =>
                    setPuntos((actuales) => [...actuales, punto])
                  }
                  onSeleccionar={seleccionar}
                  ubicacion={ubicacion}
                  barra={barra}
                />
              </div>

              {seleccionado && (
                <section className="space-y-3">
                  <h3 className="font-semibold">
                    Parcelas de {seleccionado.nombre}
                  </h3>
                  {parcelasDelTerreno.length > 0 ? (
                    <TarjetasParcelas parcelas={parcelasDelTerreno} />
                  ) : (
                    <p className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
                      Este terreno aún no tiene parcelas.
                    </p>
                  )}
                </section>
              )}

              {!seleccionado && modo === 'ver' && parcelasSueltas.length > 0 && (
                <section className="space-y-3">
                  <h3 className="font-semibold">
                    Parcelas registradas sin terreno
                  </h3>
                  <TarjetasParcelas parcelas={parcelasSueltas} />
                </section>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
