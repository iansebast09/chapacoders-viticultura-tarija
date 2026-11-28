import { supabase } from './supabase.js'

// Inserta el perfil si todavía no existe. Es seguro llamarlo dos veces
// (registro y carga de sesión pueden coincidir).
export async function crearPerfil(userId, { nombre, rol, organizacion }) {
  const { error } = await supabase
    .from('perfiles')
    .upsert(
      { id: userId, nombre, rol, organizacion },
      { onConflict: 'id', ignoreDuplicates: true },
    )
  if (error) throw error
}

async function buscarPerfil(userId) {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, rol, organizacion')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

// Devuelve el perfil del usuario. Si falta (registro con confirmación de correo,
// o inserción interrumpida), lo crea con los datos guardados al registrarse.
export async function obtenerPerfil(userId) {
  const perfil = await buscarPerfil(userId)
  if (perfil) return perfil

  const { data, error } = await supabase.auth.getUser()
  if (error) throw error

  const { nombre, rol, organizacion } = data.user.user_metadata ?? {}
  if (!nombre || !rol || !organizacion) {
    throw new Error('Tu cuenta no tiene un perfil asociado.')
  }

  await crearPerfil(userId, { nombre, rol, organizacion })
  return buscarPerfil(userId)
}
