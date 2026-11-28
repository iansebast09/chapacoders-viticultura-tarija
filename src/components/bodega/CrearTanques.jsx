import { Container, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { TANQUES_INICIALES } from '../../lib/constantes.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'

// Crea los 4 tanques de arranque. Pulsarlo dos veces no los duplica.
export default function CrearTanques({ bodegaId, texto, onCreados }) {
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const crear = async () => {
    setError('')
    setGuardando(true)
    const { error: fallo } = await supabase.from('tanques').upsert(
      TANQUES_INICIALES.map((t) => ({ ...t, bodega_id: bodegaId })),
      { onConflict: 'bodega_id,codigo', ignoreDuplicates: true },
    )
    setGuardando(false)
    if (fallo) return setError(mensajeDeError(fallo))
    onCreados()
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        className="boton-secundario"
        onClick={crear}
        disabled={guardando}
      >
        {guardando ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <Container className="size-4" />
        )}
        {texto}
      </button>
      <p className="text-xs text-stone-500">
        T-01 Moscatel, T-02 Tannat, T-03 Malbec y T-04 Cabernet, de 5.000 L
        cada uno.
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
