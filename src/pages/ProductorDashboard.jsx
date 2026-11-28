import { CircleCheck, LoaderCircle, Sprout, TriangleAlert, X } from 'lucide-react'
import { useState } from 'react'
import Encabezado from '../components/Encabezado.jsx'
import NavegacionProductor from '../components/productor/NavegacionProductor.jsx'
import VistaBitacora from '../components/productor/VistaBitacora.jsx'
import VistaEntregas from '../components/productor/VistaEntregas.jsx'
import VistaTareas from '../components/productor/VistaTareas.jsx'
import VistaTerrenos from '../components/productor/VistaTerrenos.jsx'
import RegistrarActividadModal from '../components/RegistrarActividadModal.jsx'
import { useAuth } from '../context/useAuth.js'
import { useDatosProductor } from '../hooks/useDatosProductor.js'
import { hoyISO } from '../utils/fechas.js'
import { alertasDeCarencia, esTareaPendiente } from '../utils/vinedo.js'

export default function ProductorDashboard() {
  const { perfil } = useAuth()
  const {
    terrenos,
    parcelas,
    actividades,
    tareas,
    cargando,
    error,
    recargar,
    agregar,
    reemplazar,
  } = useDatosProductor(perfil.id)
  const [pestana, setPestana] = useState('terrenos')
  const [registrando, setRegistrando] = useState(false)
  const [aviso, setAviso] = useState(null)

  const listo = !cargando && !error
  const alertas = alertasDeCarencia(parcelas, actividades, hoyISO())
  const pendientes = alertas.length + tareas.filter(esTareaPendiente).length

  const cambiarPestana = (nueva) => {
    setPestana(nueva)
    setAviso(null)
    window.scrollTo({ top: 0 })
  }

  const actividadRegistrada = ({ actividad, tarea, aviso: problema }) => {
    agregar('actividades', actividad)
    if (tarea) agregar('tareas', tarea)
    setRegistrando(false)
    setAviso(
      problema
        ? { texto: problema, error: true }
        : { texto: 'Actividad registrada en tu bitácora.' },
    )
  }

  return (
    // El margen inferior deja libre la barra de pestañas en el celular
    <div className="min-h-dvh pb-40 sm:pb-8">
      <Encabezado titulo={perfil.nombre} subtitulo={perfil.organizacion}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
          <Sprout className="size-3.5" />
          Productor
        </span>
      </Encabezado>

      <NavegacionProductor
        activa={pestana}
        onCambiar={cambiarPestana}
        pendientes={listo ? pendientes : 0}
        onRegistrar={() => {
          setAviso(null)
          setRegistrando(true)
        }}
        deshabilitado={!listo}
      />

      <main className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6">
        {aviso && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${
              aviso.error
                ? 'bg-amber-50 text-amber-900'
                : 'bg-emerald-50 text-emerald-800'
            }`}
          >
            {aviso.error ? (
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            ) : (
              <CircleCheck className="mt-0.5 size-4 shrink-0" />
            )}
            <p className="flex-1">{aviso.texto}</p>
            <button
              type="button"
              onClick={() => setAviso(null)}
              aria-label="Cerrar aviso"
              className="cursor-pointer"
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
            <div hidden={pestana !== 'terrenos'}>
              <VistaTerrenos
                productorId={perfil.id}
                terrenos={terrenos}
                parcelas={parcelas}
                actividades={actividades}
                onAgregar={agregar}
                onReemplazar={reemplazar}
              />
            </div>
            {pestana === 'bitacora' && (
              <VistaBitacora
                actividades={actividades}
                parcelas={parcelas}
                terrenos={terrenos}
              />
            )}
            {pestana === 'tareas' && (
              <VistaTareas
                productorId={perfil.id}
                tareas={tareas}
                alertas={alertas}
                parcelas={parcelas}
                terrenos={terrenos}
                onAgregar={agregar}
                onReemplazar={reemplazar}
              />
            )}
            {pestana === 'convocatorias' && (
              <VistaEntregas
                productorId={perfil.id}
                organizacion={perfil.organizacion}
                parcelas={parcelas}
                terrenos={terrenos}
                actividades={actividades}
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
          actividades={actividades}
          onRegistrada={actividadRegistrada}
          onCerrar={() => setRegistrando(false)}
        />
      )}
    </div>
  )
}
