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
  // Tabla, columna o relación inexistente
  if (['PGRST200', 'PGRST204', 'PGRST205', '42P01', '42703'].includes(error?.code))
    return 'La base de datos no está actualizada. Ejecuta supabase/schema.sql en el SQL Editor de Supabase.'

  return texto || 'Ocurrió un error inesperado.'
}
