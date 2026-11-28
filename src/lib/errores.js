// Traduce los errores más comunes de Supabase a mensajes entendibles.
export function mensajeDeError(error) {
  const texto = error?.message ?? ''

  if (/invalid login credentials/i.test(texto))
    return 'Correo o contraseña incorrectos.'
  if (/email not confirmed/i.test(texto))
    return 'Debes confirmar tu correo antes de iniciar sesión.'
  if (/already registered/i.test(texto))
    return 'Ese correo ya está registrado. Inicia sesión.'
  if (/password should be at least/i.test(texto))
    return 'La contraseña debe tener al menos 6 caracteres.'
  if (/rate limit/i.test(texto))
    return 'Demasiados intentos. Espera unos minutos y vuelve a probar.'
  if (/failed to fetch|networkerror|load failed/i.test(texto))
    return 'No se pudo conectar con el servidor. Revisa tu conexión.'
  if (error?.code === 'PGRST205' || error?.code === '42P01')
    return 'Faltan las tablas en Supabase. Ejecuta supabase/schema.sql en el SQL Editor.'

  return texto || 'Ocurrió un error inesperado.'
}
