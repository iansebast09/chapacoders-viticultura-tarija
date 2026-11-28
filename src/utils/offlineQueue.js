// Cola de actividades registradas sin señal, guardada en este dispositivo.
export const CLAVE_COLA = 'chapacoders_offline_bitacora'

// Identificador generado en el dispositivo: reenviar un registro no lo duplica.
// randomUUID solo existe en páginas seguras (HTTPS o localhost).
export function nuevoId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
}

function leerTodo() {
  try {
    const cola = JSON.parse(localStorage.getItem(CLAVE_COLA) ?? '[]')
    return Array.isArray(cola) ? cola : []
  } catch {
    return []
  }
}

// Puede lanzar si el almacenamiento está lleno o bloqueado
const escribir = (cola) =>
  localStorage.setItem(CLAVE_COLA, JSON.stringify(cola))

// Cada productor solo ve y envía lo suyo (el teléfono puede compartirse)
export const leerCola = (productorId) =>
  leerTodo().filter((r) => r.productor_id === productorId)

export function encolar(registro) {
  escribir([
    { ...registro, pendiente_sincronizar: true },
    ...leerTodo().filter((r) => r.id !== registro.id),
  ])
}

export const quitarDeCola = (id) =>
  escribir(leerTodo().filter((r) => r.id !== id))

export const anotarError = (id, error) =>
  escribir(leerTodo().map((r) => (r.id === id ? { ...r, error } : r)))
