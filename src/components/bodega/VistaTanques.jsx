import { Plus } from 'lucide-react'
import { useState } from 'react'
import { ESTADOS_TANQUE, formatearNumero } from '../../lib/constantes.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import { ocupacion } from '../../utils/vendimia.js'
import { Vacio } from '../Avisos.jsx'
import Barra from '../Barra.jsx'
import CrearTanques from './CrearTanques.jsx'
import ModalNuevoTanque from './ModalNuevoTanque.jsx'

function TarjetaTanque({ tanque, recepciones, onEstado }) {
  const lleno = Number(tanque.litros_actuales) > 0
  return (
    <li
      aria-label={`Tanque ${tanque.codigo}`}
      className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-vino-900">{tanque.codigo}</h3>
          <p className="text-sm text-stone-600">{tanque.variedad || 'Libre'}</p>
        </div>
        <select
          aria-label={`Estado del tanque ${tanque.codigo}`}
          className="min-h-11 cursor-pointer rounded-lg border border-stone-300 bg-white px-2 text-sm"
          value={tanque.estado}
          onChange={(e) => onEstado(tanque, e.target.value)}
        >
          {ESTADOS_TANQUE.map((estado) => (
            // Un tanque con vino no puede marcarse como vacío
            <option key={estado} disabled={estado === 'Vacío' && lleno}>
              {estado}
            </option>
          ))}
        </select>
      </div>
      <Barra
        etiqueta={`Llenado del tanque ${tanque.codigo}`}
        porcentaje={ocupacion(tanque)}
      />
      <p className="flex justify-between gap-2 text-sm font-medium">
        <span>
          {formatearNumero(tanque.litros_actuales)} /{' '}
          {formatearNumero(tanque.capacidad_litros)} L
        </span>
        <span>{ocupacion(tanque)}%</span>
      </p>
      <p className="text-xs text-stone-500">
        {recepciones === 1
          ? '1 recepción recibida'
          : `${recepciones} recepciones recibidas`}
      </p>
    </li>
  )
}

export default function VistaTanques({
  bodegaId,
  tanques,
  recepciones,
  onCambio,
}) {
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState('')

  const cambiarEstado = async (tanque, estado) => {
    setError('')
    const { error: fallo } = await supabase
      .from('tanques')
      .update({ estado })
      .eq('id', tanque.id)
    if (fallo) setError(mensajeDeError(fallo))
    onCambio()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Tanques</h2>
        <button
          type="button"
          className="boton-primario"
          onClick={() => setCreando(true)}
        >
          <Plus className="size-4" />
          Nuevo tanque
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {tanques.length === 0 ? (
        <div className="space-y-3">
          <Vacio>Aún no tienes tanques registrados.</Vacio>
          <CrearTanques
            bodegaId={bodegaId}
            texto="Crear tanques demo"
            onCreados={onCambio}
          />
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tanques.map((tanque) => (
            <TarjetaTanque
              key={tanque.id}
              tanque={tanque}
              recepciones={
                recepciones.filter((r) => r.tanque_id === tanque.id).length
              }
              onEstado={cambiarEstado}
            />
          ))}
        </ul>
      )}

      {creando && (
        <ModalNuevoTanque
          bodegaId={bodegaId}
          tanques={tanques}
          onCreado={() => {
            setCreando(false)
            onCambio()
          }}
          onCerrar={() => setCreando(false)}
        />
      )}
    </div>
  )
}
