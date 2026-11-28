import { LoaderCircle, RefreshCw, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMapEvents,
} from 'react-leaflet'
import Encabezado from '../components/Encabezado.jsx'
import { useAuth } from '../context/useAuth.js'
import {
  CAPA_MAPA,
  CENTRO_TARIJA,
  formatearNumero,
} from '../lib/constantes.js'
import { mensajeDeError } from '../lib/errores.js'
import { supabase } from '../lib/supabase.js'

// Privacidad por diseño: la bodega consulta únicamente datos comerciales.
const COLUMNAS_COMERCIALES = `
  id, nombre, variedad, hectareas, produccion_estimada_kg, lat, lng,
  productor:perfiles ( nombre, organizacion )
`

// Informa qué área del mapa se está viendo, para contar solo lo visible.
function ObservadorDeVista({ onCambiar }) {
  const mapa = useMapEvents({
    moveend: () => onCambiar(mapa.getBounds()),
    resize: () => onCambiar(mapa.getBounds()),
  })

  useEffect(() => {
    onCambiar(mapa.getBounds())
  }, [mapa, onCambiar])

  return null
}

export default function BodegaDashboard() {
  const { perfil } = useAuth()
  const [parcelas, setParcelas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [limites, setLimites] = useState(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true

    supabase
      .from('parcelas')
      .select(COLUMNAS_COMERCIALES)
      .order('created_at', { ascending: false })
      .then(({ data, error: fallo }) => {
        if (!vigente) return
        if (fallo) setError(mensajeDeError(fallo))
        else {
          setParcelas(data)
          setError('')
        }
        setCargando(false)
      })

    return () => {
      vigente = false
    }
  }, [intento])

  const actualizar = () => {
    setCargando(true)
    setIntento((n) => n + 1)
  }

  const visibles = limites
    ? parcelas.filter((p) => limites.contains([p.lat, p.lng]))
    : parcelas
  const kgVisibles = visibles.reduce(
    (suma, p) => suma + Number(p.produccion_estimada_kg),
    0,
  )

  return (
    <div className="flex h-dvh flex-col">
      <Encabezado titulo={perfil.organizacion} subtitulo={perfil.nombre}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">
          <ShieldCheck className="size-3.5 shrink-0" />
          Privacidad protegida: vista comercial agregada
        </span>
      </Encabezado>

      <main className="relative isolate min-h-0 flex-1">
        <MapContainer center={CENTRO_TARIJA} zoom={11} className="h-full w-full">
          <TileLayer {...CAPA_MAPA} />
          <ObservadorDeVista onCambiar={setLimites} />
          {parcelas.map((parcela) => (
            <Marker
              key={parcela.id}
              position={[parcela.lat, parcela.lng]}
              title={parcela.nombre}
            >
              <Popup autoPanPaddingTopLeft={[16, 160]}>
                <div className="min-w-52">
                  <p className="text-base font-semibold text-vino-800">
                    {parcela.productor?.organizacion}
                  </p>
                  <p className="text-xs text-stone-500">
                    Productor: {parcela.productor?.nombre}
                  </p>
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-stone-200 pt-2 text-sm">
                    <dt className="text-stone-500">Parcela</dt>
                    <dd className="text-right font-medium">{parcela.nombre}</dd>
                    <dt className="text-stone-500">Variedad</dt>
                    <dd className="text-right font-medium">
                      {parcela.variedad}
                    </dd>
                    <dt className="text-stone-500">Hectáreas</dt>
                    <dd className="text-right font-medium">
                      {formatearNumero(parcela.hectareas)} ha
                    </dd>
                    <dt className="text-stone-500">Producción est.</dt>
                    <dd className="text-right font-medium">
                      {formatearNumero(parcela.produccion_estimada_kg)} kg
                    </dd>
                  </dl>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        <aside
          aria-label="Resumen de oferta"
          className="absolute top-3 right-3 z-[1000] w-64 rounded-2xl border border-stone-200 bg-white/95 p-4 shadow-lg"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Oferta en el mapa</h2>
            <button
              type="button"
              onClick={actualizar}
              disabled={cargando}
              aria-label="Actualizar parcelas"
              title="Actualizar parcelas"
              className="cursor-pointer rounded-md p-1.5 text-stone-500 hover:bg-stone-100 disabled:cursor-wait"
            >
              {cargando ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
            </button>
          </div>

          {error ? (
            <p role="alert" className="mt-2 text-sm text-red-700">
              {error}
            </p>
          ) : (
            <>
              <dl className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-vino-50 p-2">
                  <dt className="text-xs text-stone-600">Parcelas</dt>
                  <dd className="text-xl font-bold text-vino-800">
                    {formatearNumero(visibles.length)}
                  </dd>
                </div>
                <div className="rounded-lg bg-vino-50 p-2">
                  <dt className="text-xs text-stone-600">Kg disponibles</dt>
                  <dd className="text-xl font-bold break-words text-vino-800">
                    {formatearNumero(kgVisibles)}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-xs text-stone-500">
                {!cargando && parcelas.length === 0
                  ? 'Todavía no hay parcelas registradas.'
                  : `Visibles en pantalla, de ${parcelas.length} registradas.`}
              </p>
            </>
          )}
        </aside>
      </main>
    </div>
  )
}
