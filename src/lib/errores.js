// true si la petición no llegó al servidor (sin señal o corte de red)
export const esErrorDeRed = (error) =>
  /failed to fetch|networkerror|load failed|network request failed|aborted/i.test(
    error?.message ?? '',
  )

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
  if (esErrorDeRed(error))
    return 'No se pudo conectar con el servidor. Revisa tu conexión.'
  // Tabla, columna o relación inexistente
  if (['PGRST200', 'PGRST204', 'PGRST205', '42P01', '42703'].includes(error?.code))
    return 'La base de datos no está actualizada. Ejecuta supabase/schema.sql en el SQL Editor de Supabase.'

  // Un valor nuevo (p. ej. otra variedad) que la base todavía no admite
  if (error?.code === '23514' && /variedad/i.test(texto))
    return 'La base de datos no está actualizada. Ejecuta supabase/schema.sql en el SQL Editor de Supabase.'

  if (error?.code === '23505' && /postulaciones_activa/.test(texto))
    return 'Esa parcela ya está postulada a esta convocatoria.'
  if (error?.code === '23505' && /tanques_codigo/.test(texto))
    return 'Ya tienes un tanque con ese código.'
  // La fila que se quería cambiar ya no está en el estado esperado
  if (error?.code === 'PGRST116')
    return 'El registro cambió mientras tanto. Actualiza e inténtalo de nuevo.'

  return texto || 'Ocurrió un error inesperado.'
}
