import { LoaderCircle, Save } from 'lucide-react'
import { useState } from 'react'
import { VARIEDADES } from '../../lib/constantes.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import { siguienteCodigo } from '../../utils/vendimia.js'
import Modal from '../Modal.jsx'

export default function ModalNuevoTanque({
  bodegaId,
  tanques,
  onCreado,
  onCerrar,
}) {
  const [codigo, setCodigo] = useState(() =>
    siguienteCodigo('T-', tanques.map((t) => t.codigo), 2),
  )
  const [variedad, setVariedad] = useState('Libre')
  const [capacidad, setCapacidad] = useState('5000')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const guardar = async (evento) => {
    evento.preventDefault()
    if (!codigo.trim()) return setError('Escribe el código del tanque.')
    if (!(Number(capacidad) > 0))
      return setError('La capacidad debe ser mayor a 0.')

    setError('')
    setGuardando(true)
    const { error: fallo } = await supabase.from('tanques').insert({
      bodega_id: bodegaId,
      codigo: codigo.trim().toUpperCase(),
      variedad,
      capacidad_litros: Number(capacidad),
    })
    setGuardando(false)
    if (fallo) return setError(mensajeDeError(fallo))
    onCreado()
  }

  return (
    <Modal titulo="Nuevo tanque" onCerrar={onCerrar} bloqueado={guardando}>
      <form onSubmit={guardar} noValidate className="space-y-4">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Código</span>
          <input
            className="campo"
            value={codigo}
            maxLength={20}
            onChange={(e) => setCodigo(e.target.value)}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Variedad</span>
          <select
            className="campo"
            value={variedad}
            onChange={(e) => setVariedad(e.target.value)}
          >
            {['Libre', ...VARIEDADES].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Capacidad (litros)</span>
          <input
            className="campo"
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={capacidad}
            onChange={(e) => setCapacidad(e.target.value)}
          />
        </label>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          className="boton-primario w-full"
          disabled={guardando}
        >
          {guardando ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Guardar tanque
        </button>
      </form>
    </Modal>
  )
}
