import { ShieldCheck } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Cargando, ErrorDeCarga } from '../components/Avisos.jsx'
import FichasTurnos from '../components/bodega/FichasTurnos.jsx'
import MenuLateral from '../components/bodega/MenuLateral.jsx'
import PanelVendimia from '../components/bodega/PanelVendimia.jsx'
import VistaConvocatorias from '../components/bodega/VistaConvocatorias.jsx'
import VistaMapa from '../components/bodega/VistaMapa.jsx'
import VistaRecepcion from '../components/bodega/VistaRecepcion.jsx'
import VistaTanques from '../components/bodega/VistaTanques.jsx'
import VistaTrazabilidad from '../components/bodega/VistaTrazabilidad.jsx'
import Encabezado from '../components/Encabezado.jsx'
import { useAuth } from '../context/useAuth.js'
import { useConsultas } from '../hooks/useConsultas.js'
import {
  cargarDeposito,
  cargarMercado,
  cargarOferta,
} from '../lib/consultas.js'

export default function BodegaDashboard() {
  const { perfil } = useAuth()
  const [seccion, setSeccion] = useState('panel')
  const [loteParaRecibir, setLoteParaRecibir] = useState(null)
  const [fechaDeAgenda, setFechaDeAgenda] = useState(null)
  const [visitoMapa, setVisitoMapa] = useState(false)
  // Cargas separadas: si faltan las tablas de una parte, el resto funciona
  const oferta = useConsultas(cargarOferta)
  const mercado = useConsultas(cargarMercado)
  const cargarTanques = useCallback(() => cargarDeposito(perfil.id), [perfil.id])
  const deposito = useConsultas(cargarTanques)

  const recargarTodo = () => {
    oferta.recargar()
    mercado.recargar()
    deposito.recargar()
  }

  // Refleja de inmediato una postulación cambiada y vuelve a consultar
  const postulacionCambiada = (postulacion) => {
    if (postulacion) {
      mercado.modificar((datos) => ({
        ...datos,
        postulaciones: datos.postulaciones.map((p) =>
          p.id === postulacion.id ? postulacion : p,
        ),
      }))
    }
    mercado.recargar()
  }

  const ir = (nueva, { lote = null, fecha = null } = {}) => {
    setSeccion(nueva)
    setLoteParaRecibir(lote)
    setFechaDeAgenda(fecha)
    if (nueva === 'mapa') setVisitoMapa(true)
    recargarTodo()
    window.scrollTo({ top: 0 })
  }

  const contenido = () => {
    const necesitaTanques = seccion === 'tanques' || seccion === 'trazabilidad'
    if (
      oferta.cargando ||
      mercado.cargando ||
      (necesitaTanques && deposito.cargando)
    )
      return <Cargando />

    const fallo =
      (!oferta.datos && oferta.error) ||
      (!mercado.datos && mercado.error) ||
      (necesitaTanques && !deposito.datos && deposito.error)
    if (fallo)
      return <ErrorDeCarga mensaje={fallo} onReintentar={recargarTodo} />

    const comunes = {
      bodegaId: perfil.id,
      ...oferta.datos,
      ...mercado.datos,
      onCambio: mercado.recargar,
    }

    switch (seccion) {
      case 'panel':
        return (
          <PanelVendimia
            bodegaId={perfil.id}
            oferta={oferta.datos}
            mercado={mercado.datos}
            deposito={deposito.datos}
            errorDeposito={
              deposito.cargando ? 'cargando…' : deposito.error
            }
            onNuevaRecepcion={() => ir('recepcion')}
          />
        )
      case 'convocatorias':
        return (
          <VistaConvocatorias
            {...comunes}
            onPostulacion={postulacionCambiada}
            onIrAFichas={(fecha) => ir('fichas', { fecha })}
            onIrARecepcion={() => ir('recepcion')}
          />
        )
      case 'fichas':
        return (
          <FichasTurnos
            bodegaId={perfil.id}
            oferta={oferta.datos}
            mercado={mercado.datos}
            fechaInicial={fechaDeAgenda}
            onPostulacion={postulacionCambiada}
            onRecibir={(lote) => ir('recepcion', { lote })}
          />
        )
      case 'recepcion':
        return (
          <VistaRecepcion
            {...comunes}
            bodega={perfil.organizacion}
            tanques={deposito.datos?.tanques}
            errorTanques={deposito.cargando ? 'cargando…' : deposito.error}
            loteInicial={loteParaRecibir}
            onCambio={() => {
              mercado.recargar()
              deposito.recargar()
            }}
            onTanquesCambiados={deposito.recargar}
          />
        )
      case 'tanques':
        return (
          <VistaTanques
            bodegaId={perfil.id}
            tanques={deposito.datos.tanques}
            recepciones={mercado.datos.recepciones}
            onCambio={deposito.recargar}
          />
        )
      default:
        return (
          <VistaTrazabilidad
            oferta={oferta.datos}
            mercado={mercado.datos}
            deposito={deposito.datos}
          />
        )
    }
  }

  const enMapa = seccion === 'mapa'
  const soloAgregados = enMapa || seccion === 'panel'

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <Encabezado titulo={perfil.organizacion} subtitulo={perfil.nombre}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">
          <ShieldCheck className="size-3.5 shrink-0" />
          {soloAgregados
            ? 'Privacidad protegida: vista comercial agregada'
            : 'Bitácoras solo con autorización del productor'}
        </span>
      </Encabezado>

      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        <MenuLateral activa={seccion} onElegir={(clave) => ir(clave)} />

        {/* El mapa se monta al visitarlo y luego se oculta sin desmontarse,
            para conservar la vista */}
        {visitoMapa && (
          <main
            hidden={!enMapa}
            className={`relative isolate min-w-0 flex-1 flex-col lg:min-h-0 ${enMapa ? 'flex' : ''}`}
          >
            <VistaMapa oferta={oferta} />
          </main>
        )}

        {!enMapa && (
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:overflow-y-auto">
            <div className="mx-auto max-w-6xl">{contenido()}</div>
          </main>
        )}
      </div>
    </div>
  )
}
