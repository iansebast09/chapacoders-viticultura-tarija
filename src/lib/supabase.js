import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabaseConfigurado = Boolean(url && publishableKey)

// createClient lanza una excepción sin URL; en ese caso la app muestra un
// aviso de configuración en lugar de quedar en blanco.
export const supabase = supabaseConfigurado
  ? createClient(url, publishableKey)
  : null
