import L from 'leaflet'
import { LoaderCircle, RefreshCw } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { formatearNumero } from '../../lib/constantes.js'
import { resumirVinedos } from '../../utils/comercio.js'
import { esPoligonoValido } from '../../utils/geoUtils.js'
import { Cargando, ErrorDeCarga } from '../Avisos.jsx'
import DirectorioVinedos from './DirectorioVinedos.jsx'
import MapaOferta from './MapaOferta.jsx'

const VACIO = []

const estaEnPantalla = (parcela, limites) =>
  esPoligonoValido(parcela.poligono)
    ? limites.intersects(L.latLngBounds(parcela.poligono))
    : limites.contains([parcela.lat, parcela.lng])

// Pestaña "Mapa y Viñedos": mapa y directorio comercial lado a lado.
export default function VistaMapa({ oferta, mercado }) {
  const [limites, setLimites] = useState(null)
  const [seleccion, setSeleccion] = useState(null)
  const mapa = useRef(null)
  const { datos, error, cargando, recargar } = oferta
  const postulaciones = mercado.datos?.postulaciones ?? VACIO
  const recepciones = mercado.datos?.recepciones ?? VACIO

  const { vinedos, terrenos, parcelas } = useMemo(() => {
    if (!datos) return { vinedos: VACIO, terrenos: VACIO, parcelas: VACIO }
    const perfil = new Map(datos.perfiles.map((p) => [p.id, p]))
    const terreno = new Map(datos.terrenos.map((t) => [t.id, t]))
    return {
      vinedos: resumirVinedos({ ...datos, postulaciones, recepciones }),
      terrenos: datos.terrenos.map((t) => ({
        ...t,
        productor: perfil.get(t.productor_id),
      })),
      parcelas: datos.parcelas.map((p) => ({
        ...p,
        productor: perfil.get(p.productor_id),
        terreno: terreno.get(p.terreno_id),
      })),
    }
  }, [datos, postulaciones, recepciones])

  const visibles = limites
    ? parcelas.filter((p) => estaEnPantalla(p, limites))
    : parcelas
  const kgVisibles = visibles.reduce(
    (suma, p) => suma + Number(p.produccion_estimada_kg),
    0,
  )

  const seleccionar = (id, origen) => {
    const vinedo = vinedos.find((v) => v.id === id)
    setSeleccion({ id, origen, puntos: vinedo.puntos })
    // En el celular el mapa queda arriba de la lista
    if (origen === 'lista') {
      mapa.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }

  return (
    <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
      <div ref={mapa} className="h-[55dvh] shrink-0 lg:h-auto lg:flex-1">
        <MapaOferta
          vinedos={vinedos}
          terrenos={terrenos}
          parcelas={parcelas}
          enfoque={seleccion}
          onVista={setLimites}
          onSeleccionar={seleccionar}
        />
      </div>

      <aside
        aria-label="Directorio de viñedos"
        className="space-y-3 border-stone-200 p-4 lg:w-[28rem] lg:overflow-y-auto lg:border-l"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">
            Viñedos{datos && ` (${vinedos.length})`}
          </h2>
          <button
            type="button"
            onClick={() => {
              recargar()
              mercado.recargar()
            }}
            aria-label="Actualizar oferta"
            title="Actualizar oferta"
            className="cursor-pointer rounded-md p-1.5 text-stone-500 hover:bg-stone-100"
          >
            {cargando ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
          </button>
        </div>

        {cargando ? (
          <Cargando texto="Cargando viñedos…" />
        ) : !datos ? (
          <ErrorDeCarga mensaje={error} onReintentar={recargar} />
        ) : (
          <>
            <section aria-label="Oferta visible en el mapa">
              <dl className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-vino-50 p-2">
                  <dt className="text-xs text-stone-600">Parcelas en pantalla</dt>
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
              <p className="mt-1 text-xs text-stone-500">
                Visibles en el mapa, de {parcelas.length} registradas.
              </p>
            </section>
            {!mercado.cargando && !mercado.datos && (
              <p className="text-xs text-amber-800">
                Historial comercial no disponible: {mercado.error}
              </p>
            )}
            <DirectorioVinedos
              vinedos={vinedos}
              seleccion={seleccion}
              conHistorial={Boolean(mercado.datos)}
              onSeleccionar={seleccionar}
            />
          </>
        )}
      </aside>
    </div>
  )
}
