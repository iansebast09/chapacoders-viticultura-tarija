import { LoaderCircle, RefreshCw } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { resumirVinedos } from '../../utils/comercio.js'
import { Cargando, ErrorDeCarga } from '../Avisos.jsx'
import DirectorioVinedos from './DirectorioVinedos.jsx'
import MapaOferta from './MapaOferta.jsx'

const VACIO = []

// "Mapa y viñedos": mapa y directorio de perfiles lado a lado.
export default function VistaMapa({ oferta }) {
  const [seleccion, setSeleccion] = useState(null)
  const mapa = useRef(null)
  const { datos, error, cargando, recargar } = oferta
  const vinedos = useMemo(
    () => (datos ? resumirVinedos(datos) : VACIO),
    [datos],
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
          terrenos={datos?.terrenos ?? VACIO}
          parcelas={datos?.parcelas ?? VACIO}
          enfoque={seleccion}
          onSeleccionar={seleccionar}
        />
      </div>

      <aside
        aria-label="Directorio de viñedos"
        className="space-y-3 border-stone-200 p-4 lg:w-96 lg:overflow-y-auto lg:border-l"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">
            Viñedos{datos && ` (${vinedos.length})`}
          </h2>
          <button
            type="button"
            onClick={recargar}
            aria-label="Actualizar viñedos"
            title="Actualizar viñedos"
            className="flex size-11 cursor-pointer items-center justify-center rounded-md text-stone-500 hover:bg-stone-100"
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
          <DirectorioVinedos
            vinedos={vinedos}
            seleccion={seleccion}
            onSeleccionar={seleccionar}
          />
        )}
      </aside>
    </div>
  )
}
