import { CircleCheck, LoaderCircle, Sprout, TriangleAlert, X } from 'lucide-react'
import { useState } from 'react'
import Encabezado from '../components/Encabezado.jsx'
import {
  BannerPendientes,
  IndicadorConexion,
} from '../components/productor/Conexion.jsx'
import NavegacionProductor from '../components/productor/NavegacionProductor.jsx'
import VistaBitacora from '../components/productor/VistaBitacora.jsx'
import VistaEntregas from '../components/productor/VistaEntregas.jsx'
import VistaTerrenos from '../components/productor/VistaTerrenos.jsx'
import RegistrarActividadModal from '../components/RegistrarActividadModal.jsx'
import { useAuth } from '../context/useAuth.js'
import { useColaOffline } from '../hooks/useColaOffline.js'
import { useDatosProductor } from '../hooks/useDatosProductor.js'

export default function ProductorDashboard() {
  const { perfil } = useAuth()
  const {
    terrenos,
    parcelas,
    actividades: registradas,
    cargando,
    error,
    recargar,
    agregar,
    reemplazar,
  } = useDatosProductor(perfil.id)
  const [pestana, setPestana] = useState('parcelas')
  const [registrando, setRegistrando] = useState(false)
  const [aviso, setAviso] = useState(null)

  const listo = !cargando && !error
  const conexion = useColaOffline(perfil.id, {
    listo,
    onSincronizada: (actividad) => {
      agregar('actividades', actividad)
      setAviso(null)
    },
  })
  // Lo pendiente de enviar ya se ve en la bitácora
  const enServidor = new Set(registradas.map((a) => a.id))
  const actividades = [
    ...conexion.cola.filter((r) => !enServidor.has(r.id)),
    ...registradas,
  ]

  const cambiarPestana = (nueva) => {
    setPestana(nueva)
    setAviso(null)
    window.scrollTo({ top: 0 })
  }

  const actividadRegistrada = ({ actividad, pendiente, sinFoto }) => {
    setRegistrando(false)
    if (pendiente) {
      setAviso({
        texto: `Actividad guardada en este dispositivo. Se enviará al recuperar la señal.${
          sinFoto ? ' No hubo espacio para la foto de la receta.' : ''
        }`,
        error: true,
      })
      return
    }
    agregar('actividades', actividad)
    setAviso({ texto: 'Actividad registrada en tu bitácora.' })
  }

  return (
    // El margen inferior deja libre la barra de navegación del celular
    <div className="min-h-dvh pb-20 md:pb-8">
      <Encabezado titulo={perfil.nombre} subtitulo={perfil.organizacion}>
        <IndicadorConexion
          conectado={conexion.conectado}
          simulado={conexion.simulado}
          onSimular={(activo) => {
            setAviso(null)
            conexion.simular(activo)
          }}
        />
        <span className="hidden items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 md:inline-flex">
          <Sprout className="size-3.5" />
          Productor
        </span>
      </Encabezado>

      <NavegacionProductor activa={pestana} onCambiar={cambiarPestana} />

      <main className="mx-auto max-w-7xl space-y-4 p-3 sm:p-6">
        <BannerPendientes
          cola={conexion.cola}
          conectado={conexion.conectado}
          sincronizando={conexion.sincronizando}
          onSincronizar={conexion.sincronizar}
          onDescartar={conexion.descartar}
          parcelas={parcelas}
          terrenos={terrenos}
        />
        {aviso && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-lg py-1 pr-1 pl-3 text-sm ${
              aviso.error
                ? 'bg-amber-50 text-amber-900'
                : 'bg-emerald-50 text-emerald-800'
            }`}
          >
            {aviso.error ? (
              <TriangleAlert className="size-4 shrink-0" />
            ) : (
              <CircleCheck className="size-4 shrink-0" />
            )}
            <p className="flex-1">{aviso.texto}</p>
            <button
              type="button"
              onClick={() => setAviso(null)}
              aria-label="Cerrar aviso"
              className="flex size-11 shrink-0 cursor-pointer items-center justify-center"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {cargando ? (
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <LoaderCircle className="size-4 animate-spin" />
            Cargando tu viñedo…
          </p>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
            <button type="button" className="boton-secundario" onClick={recargar}>
              Reintentar
            </button>
          </div>
        ) : (
          <>
            {/* Se oculta sin desmontar para no perder el mapa ni un dibujo */}
            <div hidden={pestana !== 'parcelas'}>
              <VistaTerrenos
                productorId={perfil.id}
                terrenos={terrenos}
                parcelas={parcelas}
                onAgregar={agregar}
                onReemplazar={reemplazar}
              />
            </div>
            {pestana === 'bitacora' && (
              <VistaBitacora
                actividades={actividades}
                parcelas={parcelas}
                terrenos={terrenos}
                onRegistrar={() => {
                  setAviso(null)
                  setRegistrando(true)
                }}
              />
            )}
            {pestana === 'convocatorias' && (
              <VistaEntregas
                productorId={perfil.id}
                organizacion={perfil.organizacion}
                parcelas={parcelas}
                terrenos={terrenos}
                sinSincronizar={conexion.cola.length}
              />
            )}
          </>
        )}
      </main>

      {registrando && (
        <RegistrarActividadModal
          productorId={perfil.id}
          parcelas={parcelas}
          terrenos={terrenos}
          sinConexion={!conexion.conectado}
          onEncolar={conexion.encolar}
          onRegistrada={actividadRegistrada}
          onCerrar={() => setRegistrando(false)}
        />
      )}
    </div>
  )
}
