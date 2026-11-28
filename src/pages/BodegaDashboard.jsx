import L from 'leaflet'
import { LoaderCircle, RefreshCw, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import MapaOferta from '../components/bodega/MapaOferta.jsx'
import Encabezado from '../components/Encabezado.jsx'
import { useAuth } from '../context/useAuth.js'
import { formatearNumero } from '../lib/constantes.js'
import { mensajeDeError } from '../lib/errores.js'
import { supabase } from '../lib/supabase.js'
import { esPoligonoValido } from '../utils/geoUtils.js'

// Privacidad por diseño: la bodega consulta únicamente datos comerciales.
const COLUMNAS_PARCELA = `
  id, terreno_id, nombre, variedad, hectareas, produccion_estimada_kg,
  lat, lng, poligono, color,
  productor:perfiles ( nombre, organizacion ),
  terreno:terrenos ( nombre )
`
const COLUMNAS_TERRENO = `
  id, nombre, poligono, hectareas_totales, centro_lat, centro_lng,
  productor:perfiles ( nombre, organizacion )
`

const estaEnPantalla = (parcela, limites) =>
  esPoligonoValido(parcela.poligono)
    ? limites.intersects(L.latLngBounds(parcela.poligono))
    : limites.contains([parcela.lat, parcela.lng])

export default function BodegaDashboard() {
  const { perfil } = useAuth()
  const [oferta, setOferta] = useState({ terrenos: [], parcelas: [] })
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [limites, setLimites] = useState(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    const consultar = (tabla, columnas) =>
      supabase
        .from(tabla)
        .select(columnas)
        .order('created_at', { ascending: false })

    Promise.all([
      consultar('terrenos', COLUMNAS_TERRENO),
      consultar('parcelas', COLUMNAS_PARCELA),
    ]).then(([resTerrenos, resParcelas]) => {
      if (!vigente) return
      const fallo = resTerrenos.error ?? resParcelas.error
      if (fallo) setError(mensajeDeError(fallo))
      else {
        setOferta({ terrenos: resTerrenos.data, parcelas: resParcelas.data })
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

  const { terrenos, parcelas } = oferta
  const visibles = limites
    ? parcelas.filter((p) => estaEnPantalla(p, limites))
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
        <MapaOferta terrenos={terrenos} parcelas={parcelas} onVista={setLimites} />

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
              aria-label="Actualizar oferta"
              title="Actualizar oferta"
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
