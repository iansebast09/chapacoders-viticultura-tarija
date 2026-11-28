import { Map, Scale, ScrollText, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Cargando, ErrorDeCarga } from '../components/Avisos.jsx'
import BarraPestanas from '../components/BarraPestanas.jsx'
import VistaConvocatorias from '../components/bodega/VistaConvocatorias.jsx'
import VistaMapa from '../components/bodega/VistaMapa.jsx'
import VistaRecepcion from '../components/bodega/VistaRecepcion.jsx'
import Encabezado from '../components/Encabezado.jsx'
import { useAuth } from '../context/useAuth.js'
import { useConsultas } from '../hooks/useConsultas.js'
import { cargarMercado, cargarOferta } from '../lib/consultas.js'

const PESTANAS = [
  { clave: 'mapa', texto: 'Mapa y Viñedos', Icono: Map },
  {
    clave: 'convocatorias',
    texto: 'Convocatorias y Postulaciones',
    Icono: ScrollText,
  },
  { clave: 'recepcion', texto: 'Recepción y Báscula', Icono: Scale },
]

export default function BodegaDashboard() {
  const { perfil } = useAuth()
  const [pestana, setPestana] = useState('mapa')
  // Cargas separadas: el mapa funciona aunque falle la parte de convocatorias
  const oferta = useConsultas(cargarOferta)
  const mercado = useConsultas(cargarMercado)

  const recargarTodo = () => {
    oferta.recargar()
    mercado.recargar()
  }

  const cambiarPestana = (nueva) => {
    setPestana(nueva)
    recargarTodo()
    window.scrollTo({ top: 0 })
  }

  const gestion = () => {
    if (oferta.cargando || mercado.cargando) return <Cargando />
    if (!oferta.datos || !mercado.datos)
      return (
        <ErrorDeCarga
          mensaje={mercado.error || oferta.error}
          onReintentar={recargarTodo}
        />
      )

    const comunes = {
      bodegaId: perfil.id,
      ...oferta.datos,
      ...mercado.datos,
      onCambio: mercado.recargar,
    }
    return pestana === 'convocatorias' ? (
      <VistaConvocatorias
        {...comunes}
        onIrARecepcion={() => cambiarPestana('recepcion')}
      />
    ) : (
      <VistaRecepcion {...comunes} bodega={perfil.organizacion} />
    )
  }

  const enMapa = pestana === 'mapa'

  return (
    <div
      className={`flex min-h-dvh flex-col pb-16 sm:pb-0 ${enMapa ? 'lg:h-dvh' : ''}`}
    >
      <Encabezado titulo={perfil.organizacion} subtitulo={perfil.nombre}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">
          <ShieldCheck className="size-3.5 shrink-0" />
          {enMapa
            ? 'Privacidad protegida: vista comercial agregada'
            : 'Bitácoras solo con autorización del productor'}
        </span>
      </Encabezado>

      <BarraPestanas
        pestanas={PESTANAS}
        activa={pestana}
        onCambiar={cambiarPestana}
      />

      {/* El mapa se oculta sin desmontarse para conservar la vista */}
      <main
        hidden={!enMapa}
        className={`relative isolate flex-1 flex-col lg:min-h-0 ${enMapa ? 'flex' : ''}`}
      >
        <VistaMapa oferta={oferta} mercado={mercado} />
      </main>

      {!enMapa && (
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6">{gestion()}</main>
      )}
    </div>
  )
}
