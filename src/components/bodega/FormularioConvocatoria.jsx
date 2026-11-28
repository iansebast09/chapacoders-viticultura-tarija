import { LoaderCircle, Plus } from 'lucide-react'
import { useState } from 'react'
import { VARIEDADES } from '../../lib/constantes.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import { hoyISO } from '../../utils/fechas.js'

const VACIO = {
  titulo: '',
  variedad: VARIEDADES[0],
  cantidad: '',
  brix: '20',
  fechaLimite: '',
}

export default function FormularioConvocatoria({ bodegaId, onCreada }) {
  const [form, setForm] = useState(VACIO)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const cambiar = (evento) => {
    const { name, value } = evento.target
    setForm((actual) => ({ ...actual, [name]: value }))
    setError('')
  }

  const guardar = async (evento) => {
    evento.preventDefault()
    const cantidad = Number(form.cantidad)
    const brix = Number(form.brix)

    if (!form.titulo.trim()) return setError('Escribe un título.')
    if (!(cantidad > 0))
      return setError('La cantidad requerida debe ser mayor a 0.')
    if (form.brix === '' || !(brix >= 0 && brix <= 40))
      return setError('El °Brix mínimo debe estar entre 0 y 40.')
    if (!form.fechaLimite || form.fechaLimite < hoyISO())
      return setError('Elige una fecha límite de hoy en adelante.')

    setGuardando(true)
    const { error: fallo } = await supabase.from('convocatorias').insert({
      bodega_id: bodegaId,
      titulo: form.titulo.trim(),
      variedad: form.variedad,
      cantidad_requerida_qq: cantidad,
      brix_minimo: brix,
      fecha_limite: form.fechaLimite,
    })
    setGuardando(false)

    if (fallo) return setError(mensajeDeError(fallo))
    setForm(VACIO)
    onCreada()
  }

  const entrada = (name, etiqueta, props) => (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{etiqueta}</span>
      <input
        className="campo"
        name={name}
        value={form[name]}
        onChange={cambiar}
        {...props}
      />
    </label>
  )
  const numero = { type: 'number', min: '0', step: 'any', inputMode: 'decimal' }

  return (
    <form
      onSubmit={guardar}
      noValidate
      className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
    >
      <h3 className="text-lg font-semibold">Crear Nueva Convocatoria</h3>
      {entrada('titulo', 'Título', { placeholder: 'Ej. Moscatel vendimia 2027' })}
      <label className="block space-y-1">
        <span className="text-sm font-medium">Variedad de uva</span>
        <select
          className="campo"
          name="variedad"
          value={form.variedad}
          onChange={cambiar}
        >
          {VARIEDADES.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        {entrada('cantidad', 'Cantidad (qq)', numero)}
        {entrada('brix', '°Brix mínimo', numero)}
      </div>
      {entrada('fechaLimite', 'Fecha límite', { type: 'date', min: hoyISO() })}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      <button type="submit" className="boton-primario w-full" disabled={guardando}>
        {guardando ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <Plus className="size-4" />
        )}
        Publicar convocatoria
      </button>
    </form>
  )
}
