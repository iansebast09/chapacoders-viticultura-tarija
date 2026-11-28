import { useCallback, useEffect, useState } from 'react'
import { mensajeDeError } from '../lib/errores.js'
import { crearPerfil, obtenerPerfil } from '../lib/perfiles.js'
import { supabase, supabaseConfigurado } from '../lib/supabase.js'
import { AuthContext } from './useAuth.js'

const SIN_PERFIL = { userId: null, perfil: null, error: '' }

export function AuthProvider({ children }) {
  // undefined = todavía restaurando la sesión guardada
  const [session, setSession] = useState(
    supabaseConfigurado ? undefined : null,
  )
  const [resultado, setResultado] = useState(SIN_PERFIL)
  const [intento, setIntento] = useState(0)
  const userId = session?.user.id ?? null

  useEffect(() => {
    if (!supabaseConfigurado) return
    // Emite INITIAL_SESSION al suscribirse, así se mantiene la sesión al
    // recargar. No se deben llamar otras funciones de Supabase aquí dentro.
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => {
      setSession(nueva)
      if (!nueva) setResultado(SIN_PERFIL)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) return
    let vigente = true

    obtenerPerfil(userId)
      .then((perfil) => {
        if (vigente) setResultado({ userId, perfil, error: '' })
      })
      .catch((error) => {
        if (vigente)
          setResultado({ userId, perfil: null, error: mensajeDeError(error) })
      })

    return () => {
      vigente = false
    }
  }, [userId, intento])

  const iniciarSesion = useCallback(async ({ email, password }) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
  }, [])

  const registrarse = useCallback(async ({ email, password, ...datos }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: datos },
    })
    if (error) throw error

    // Con confirmación de correo activa, Supabase no devuelve error para un
    // correo repetido: responde un usuario sin identidades.
    if (data.user?.identities?.length === 0) {
      throw new Error('User already registered')
    }

    // Sin sesión, el perfil se creará en el primer inicio de sesión.
    if (!data.session) return { requiereConfirmacion: true }

    await crearPerfil(data.user.id, datos)
    return { requiereConfirmacion: false }
  }, [])

  const cerrarSesion = useCallback(async () => {
    await supabase.auth.signOut({ scope: 'local' })
  }, [])

  const reintentarPerfil = useCallback(() => {
    setResultado(SIN_PERFIL)
    setIntento((n) => n + 1)
  }, [])

  const perfilListo = userId !== null && resultado.userId === userId

  const valor = {
    session,
    perfil: perfilListo ? resultado.perfil : null,
    errorPerfil: perfilListo ? resultado.error : '',
    cargando: session === undefined || (userId !== null && !perfilListo),
    iniciarSesion,
    registrarse,
    cerrarSesion,
    reintentarPerfil,
  }

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
