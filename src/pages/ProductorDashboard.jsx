import { CircleCheck, LoaderCircle, MapPin, Save, Sprout } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet'
import Encabezado from '../components/Encabezado.jsx'
import { useAuth } from '../context/useAuth.js'
import {
  CAPA_MAPA,
  CENTRO_TARIJA,
  VARIEDADES,
  formatearNumero,
} from '../lib/constantes.js'
import { mensajeDeError } from '../lib/errores.js'
import { supabase } from '../lib/supabase.js'

const COLUMNAS =
  'id, nombre, variedad, hectareas, produccion_estimada_kg, lat, lng, created_at'

const FORMULARIO_VACIO = {
  nombre: '',
  variedad: VARIEDADES[0],
  hectareas: '',
  produccion: '',
}

const aCoordenadas = (latlng) => {
  const { lat, lng } = latlng.wrap()
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
}

function SelectorUbicacion({ posicion, onCambiar }) {
  useMapEvents({
    click: (evento) => onCambiar(aCoordenadas(evento.latlng)),
  })

  if (!posicion) return null

  return (
    <Marker
      position={[posicion.lat, posicion.lng]}
      draggable
      eventHandlers={{
        dragend: (evento) =>
          onCambiar(aCoordenadas(evento.target.getLatLng())),
      }}
    />
  )
}

export default function ProductorDashboard() {
  const { perfil } = useAuth()
  const [form, setForm] = useState(FORMULARIO_VACIO)
  const [posicion, setPosicion] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')
  const [parcelas, setParcelas] = useState([])
  const [cargandoLista, setCargandoLista] = useState(true)
  const [errorLista, setErrorLista] = useState('')
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true

    supabase
      .from('parcelas')
      .select(COLUMNAS)
      .eq('productor_id', perfil.id)
      .order('created_at', { ascending: false })
      .then(({ data, error: fallo }) => {
        if (!vigente) return
        if (fallo) setErrorLista(mensajeDeError(fallo))
        else {
          setParcelas(data)
          setErrorLista('')
        }
        setCargandoLista(false)
      })

    return () => {
      vigente = false
    }
  }, [perfil.id, intento])

  const recargarLista = () => {
    setCargandoLista(true)
    setIntento((n) => n + 1)
  }

  const cambiar = (evento) => {
    const { name, value } = evento.target
    setForm((actual) => ({ ...actual, [name]: value }))
    setExito('')
  }

  const elegirUbicacion = (coordenadas) => {
    setPosicion(coordenadas)
    setError('')
    setExito('')
  }

  const guardar = async (evento) => {
    evento.preventDefault()
    setError('')
    setExito('')

    const nombre = form.nombre.trim()
    if (!nombre) return setError('Escribe el nombre de la parcela.')
    if (!(Number(form.hectareas) > 0))
      return setError('Las hectáreas deben ser mayores a 0.')
    if (!posicion)
      return setError('Haz clic en el mapa para marcar la ubicación.')

    setGuardando(true)
    const { data, error: fallo } = await supabase
      .from('parcelas')
      .insert({
        productor_id: perfil.id,
        nombre,
        variedad: form.variedad,
        hectareas: Number(form.hectareas),
        produccion_estimada_kg: Number(form.produccion),
        lat: posicion.lat,
        lng: posicion.lng,
      })
      .select(COLUMNAS)
      .single()
    setGuardando(false)

    if (fallo) return setError(mensajeDeError(fallo))

    setParcelas((actuales) => [data, ...actuales])
    setForm(FORMULARIO_VACIO)
    setPosicion(null)
    setExito(`Parcela "${data.nombre}" guardada.`)
  }

  return (
    <div className="min-h-dvh">
      <Encabezado titulo={perfil.nombre} subtitulo={perfil.organizacion}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
          <Sprout className="size-3.5" />
          Productor
        </span>
      </Encabezado>

      <main className="mx-auto max-w-6xl space-y-8 p-4 sm:p-6">
        <section className="grid gap-6 lg:grid-cols-[22rem_1fr]">
          <form
            onSubmit={guardar}
            className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-semibold">Registrar parcela</h2>

            <label className="block space-y-1">
              <span className="text-sm font-medium">Nombre de la parcela</span>
              <input
                className="campo"
                name="nombre"
                value={form.nombre}
                onChange={cambiar}
                placeholder="Ej. La Angostura"
                required
              />
            </label>

            <label className="block space-y-1">
              <span className="text-sm font-medium">Variedad de uva</span>
              <select
                className="campo"
                name="variedad"
                value={form.variedad}
                onChange={cambiar}
              >
                {VARIEDADES.map((variedad) => (
                  <option key={variedad} value={variedad}>
                    {variedad}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-sm font-medium">Hectáreas</span>
                <input
                  className="campo"
                  type="number"
                  name="hectareas"
                  value={form.hectareas}
                  onChange={cambiar}
                  min="0"
                  step="any"
                  inputMode="decimal"
                  required
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium">Producción est. (kg)</span>
                <input
                  className="campo"
                  type="number"
                  name="produccion"
                  value={form.produccion}
                  onChange={cambiar}
                  min="0"
                  step="any"
                  inputMode="decimal"
                  required
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                ['Latitud', posicion?.lat],
                ['Longitud', posicion?.lng],
              ].map(([etiqueta, valor]) => (
                <label key={etiqueta} className="block space-y-1">
                  <span className="text-sm font-medium">{etiqueta}</span>
                  <input
                    className="campo bg-stone-100 text-stone-600"
                    value={valor ?? ''}
                    placeholder="Clic en el mapa"
                    readOnly
                  />
                </label>
              ))}
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            )}
            {exito && (
              <p
                role="status"
                className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
              >
                <CircleCheck className="size-4 shrink-0" />
                {exito}
              </p>
            )}

            <button
              type="submit"
              className="boton-primario w-full"
              disabled={guardando || cargandoLista}
            >
              {guardando ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Guardar parcela
            </button>
          </form>

          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-2 text-sm text-stone-600">
              <MapPin className="size-4 shrink-0 text-vino-700" />
              Haz clic en el mapa para ubicar tu parcela. También puedes
              arrastrar el marcador.
            </p>
            <div className="isolate h-96 overflow-hidden rounded-2xl border border-stone-200 shadow-sm lg:h-auto lg:flex-1">
              <MapContainer
                center={CENTRO_TARIJA}
                zoom={12}
                className="h-full w-full"
              >
                <TileLayer {...CAPA_MAPA} />
                <SelectorUbicacion
                  posicion={posicion}
                  onCambiar={elegirUbicacion}
                />
              </MapContainer>
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">
            Mis parcelas
            {!cargandoLista && !errorLista && ` (${parcelas.length})`}
          </h2>

          {cargandoLista ? (
            <p className="flex items-center gap-2 text-sm text-stone-600">
              <LoaderCircle className="size-4 animate-spin" />
              Cargando parcelas…
            </p>
          ) : errorLista ? (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {errorLista}
              <button
                type="button"
                className="boton-secundario"
                onClick={recargarLista}
              >
                Reintentar
              </button>
            </div>
          ) : parcelas.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
              Aún no registraste parcelas.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {parcelas.map((parcela) => (
                <li
                  key={parcela.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
                >
                  <h3 className="font-semibold">{parcela.nombre}</h3>
                  <p className="text-sm text-vino-700">{parcela.variedad}</p>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="text-stone-500">Hectáreas</dt>
                      <dd className="font-medium">
                        {formatearNumero(parcela.hectareas)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-stone-500">Producción est.</dt>
                      <dd className="font-medium">
                        {formatearNumero(parcela.produccion_estimada_kg)} kg
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-xs text-stone-400">
                    {parcela.lat.toFixed(5)}, {parcela.lng.toFixed(5)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}
