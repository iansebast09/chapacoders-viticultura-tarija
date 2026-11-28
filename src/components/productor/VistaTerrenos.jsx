import { ArrowLeft, CircleCheck, MapPin, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { contarParcelas, formatearNumero } from '../../lib/constantes.js'
import { supabase } from '../../lib/supabase.js'
import { COLORES_PARCELA, esPoligonoValido } from '../../utils/geoUtils.js'
import FormularioParcela from './FormularioParcela.jsx'
import FormularioTerreno from './FormularioTerreno.jsx'
import ListaTerrenos from './ListaTerrenos.jsx'
import MapaProductor from './MapaProductor.jsx'
import TarjetasParcelas from './TarjetasParcelas.jsx'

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

// Pestaña "Terrenos y Parcelas": paso 1 terrenos, paso 2 parcelas.
export default function VistaTerrenos({
  productorId,
  terrenos,
  parcelas,
  actividades,
  onAgregar,
  onReemplazar,
}) {
  const [seleccionadoId, setSeleccionadoId] = useState(null)
  // 'ver' | 'terreno' (dibujando) | 'parcela' (dibujando) | 'datos' (sin dibujo)
  const [modo, setModo] = useState('ver')
  const [puntos, setPuntos] = useState([])
  const [colorParcela, setColorParcela] = useState(COLORES_PARCELA[0])
  const [enEdicion, setEnEdicion] = useState(null)
  const [exito, setExito] = useState('')

  const [ubicacion, setUbicacion] = useState(null)
  const [ubicando, setUbicando] = useState(false)
  const [errorUbicacion, setErrorUbicacion] = useState('')
  // Permite ignorar respuestas del GPS que llegan después de salir del dibujo
  const solicitudGps = useRef(0)

  const seleccionado = terrenos.find((t) => t.id === seleccionadoId) ?? null
  const parcelasDelTerreno = parcelas.filter(
    (p) => p.terreno_id === seleccionadoId,
  )
  const parcelasSueltas = parcelas.filter((p) => !p.terreno_id)
  const dibujando = modo === 'terreno' || modo === 'parcela'

  const cambiarModo = (nuevo) => {
    solicitudGps.current += 1
    setModo(nuevo)
    setPuntos([])
    setEnEdicion(null)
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

  const editarParcela = (parcela) => {
    cambiarModo(parcela.terreno_id ? 'parcela' : 'datos')
    setEnEdicion(parcela)
    setColorParcela(parcela.color ?? COLORES_PARCELA[0])
    if (esPoligonoValido(parcela.poligono)) setPuntos(parcela.poligono)
  }

  const terrenoGuardado = (terreno) => {
    onAgregar('terrenos', terreno)
    seleccionar(terreno.id)
    setExito(`Terreno "${terreno.nombre}" guardado. Ya puedes dividirlo en parcelas.`)
  }

  const parcelaGuardada = (parcela) => {
    if (enEdicion) onReemplazar('parcelas', parcela)
    else onAgregar('parcelas', parcela)
    cambiarModo('ver')
    setExito(`Parcela "${parcela.nombre}" guardada.`)
  }

  const cambiarEtapa = async (parcela, etapa) => {
    const { data, error } = await supabase
      .from('parcelas')
      .update({ etapa_actual: etapa })
      .eq('id', parcela.id)
      .select()
      .single()
    if (error) throw error
    onReemplazar('parcelas', data)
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
  const tarjetas = { actividades, onEtapa: cambiarEtapa }
  // Solo se puede empezar a editar cuando no hay otro formulario abierto
  if (modo === 'ver') tarjetas.onEditar = editarParcela

  return (
    <div className="space-y-4">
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

      <div className="grid items-start gap-4 lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-6">
        <div className="min-w-0 space-y-2 lg:col-start-2 lg:row-start-1">
          {dibujando && (
            <p className="flex items-center gap-2 text-sm text-stone-600">
              <MapPin className="size-4 shrink-0 text-vino-700" />
              Haz clic en el mapa para agregar cada esquina del área.
            </p>
          )}
          <div className="h-[28rem] overflow-hidden rounded-2xl border border-stone-200 shadow-sm lg:h-[36rem]">
            <MapaProductor
              terrenos={terrenos}
              parcelas={parcelas.filter((p) => p.id !== enEdicion?.id)}
              seleccionado={seleccionado}
              dibujando={dibujando}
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
        </div>

        <aside className="space-y-3 lg:col-start-1 lg:row-span-2 lg:row-start-1">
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
              productorId={productorId}
              puntos={puntos}
              onGuardado={terrenoGuardado}
              onCancelar={() => cambiarModo('ver')}
            />
          ) : modo === 'datos' || (modo === 'parcela' && seleccionado) ? (
            <FormularioParcela
              key={enEdicion?.id ?? 'nueva'}
              productorId={productorId}
              terreno={modo === 'parcela' ? seleccionado : null}
              parcela={enEdicion}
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
                <h3 className="text-lg font-semibold">{seleccionado.nombre}</h3>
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

        <div className="min-w-0 lg:col-start-2 lg:row-start-2">
          {seleccionado && (
            <section className="space-y-3">
              <h3 className="font-semibold">Parcelas de {seleccionado.nombre}</h3>
              {parcelasDelTerreno.length > 0 ? (
                <TarjetasParcelas parcelas={parcelasDelTerreno} {...tarjetas} />
              ) : (
                <p className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
                  Este terreno aún no tiene parcelas.
                </p>
              )}
            </section>
          )}

          {!seleccionado && modo !== 'terreno' && parcelasSueltas.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-semibold">Parcelas registradas sin terreno</h3>
              <TarjetasParcelas parcelas={parcelasSueltas} {...tarjetas} />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
