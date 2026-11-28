import { Grape, LoaderCircle, Sprout, Wine } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { mensajeDeError } from '../lib/errores.js'

const ROLES = [
  {
    valor: 'productor',
    titulo: 'Productor',
    detalle: 'Registro mis parcelas',
    Icono: Sprout,
  },
  {
    valor: 'bodega',
    titulo: 'Bodega',
    detalle: 'Busco oferta de uva',
    Icono: Wine,
  },
]

const FORMULARIO_VACIO = {
  rol: 'productor',
  nombre: '',
  organizacion: '',
  email: '',
  password: '',
}

export default function AuthPage() {
  const { iniciarSesion, registrarse } = useAuth()
  const [modo, setModo] = useState('login')
  const [form, setForm] = useState(FORMULARIO_VACIO)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const esRegistro = modo === 'registro'

  const cambiar = (evento) => {
    const { name, value } = evento.target
    setForm((actual) => ({ ...actual, [name]: value }))
  }

  const cambiarModo = (nuevo) => {
    setModo(nuevo)
    setError('')
    setAviso('')
  }

  const enviar = async (evento) => {
    evento.preventDefault()
    setError('')
    setAviso('')

    const email = form.email.trim()
    const nombre = form.nombre.trim()
    const organizacion = form.organizacion.trim()

    if (esRegistro && (!nombre || !organizacion)) {
      setError('Completa tu nombre y el nombre del viñedo o bodega.')
      return
    }

    setEnviando(true)
    try {
      if (esRegistro) {
        const { requiereConfirmacion } = await registrarse({
          email,
          password: form.password,
          nombre,
          organizacion,
          rol: form.rol,
        })
        if (requiereConfirmacion) {
          setModo('login')
          setAviso(
            'Cuenta creada. Revisa tu correo, confírmala y luego inicia sesión.',
          )
        }
      } else {
        await iniciarSesion({ email, password: form.password })
      }
    } catch (fallo) {
      setError(mensajeDeError(fallo))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-vino-50 via-stone-50 to-vino-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-vino-700 text-white">
            <Grape className="size-6" />
          </span>
          <h1 className="text-2xl font-bold text-vino-900">
            Viticultura Tarija
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Conectando viñedos y bodegas del valle
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1">
          {[
            ['login', 'Iniciar sesión'],
            ['registro', 'Crear cuenta'],
          ].map(([valor, texto]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={modo === valor}
              disabled={enviando}
              onClick={() => cambiarModo(valor)}
              className={`cursor-pointer rounded-md py-2 text-sm font-medium transition-colors ${
                modo === valor
                  ? 'bg-white text-vino-800 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {texto}
            </button>
          ))}
        </div>

        <form onSubmit={enviar} className="space-y-4">
          {esRegistro && (
            <>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">
                  ¿Cuál es tu rol?
                </legend>
                <div className="grid grid-cols-2 gap-3">
                  {ROLES.map(({ valor, titulo, detalle, Icono }) => (
                    <label
                      key={valor}
                      className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-stone-200 p-3 text-center transition-colors hover:border-vino-200 has-checked:border-vino-700 has-checked:bg-vino-50 has-focus-visible:ring-2 has-focus-visible:ring-vino-500"
                    >
                      <input
                        type="radio"
                        name="rol"
                        value={valor}
                        checked={form.rol === valor}
                        onChange={cambiar}
                        className="sr-only"
                      />
                      <Icono className="size-7 text-vino-700" />
                      <span className="text-sm font-semibold">{titulo}</span>
                      <span className="text-xs text-stone-500">{detalle}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="block space-y-1">
                <span className="text-sm font-medium">Nombre completo</span>
                <input
                  className="campo"
                  name="nombre"
                  value={form.nombre}
                  onChange={cambiar}
                  autoComplete="name"
                  required
                />
              </label>

              <label className="block space-y-1">
                <span className="text-sm font-medium">
                  {form.rol === 'bodega'
                    ? 'Nombre de la bodega'
                    : 'Nombre del viñedo'}
                </span>
                <input
                  className="campo"
                  name="organizacion"
                  value={form.organizacion}
                  onChange={cambiar}
                  autoComplete="organization"
                  required
                />
              </label>
            </>
          )}

          <label className="block space-y-1">
            <span className="text-sm font-medium">Correo</span>
            <input
              className="campo"
              type="email"
              name="email"
              value={form.email}
              onChange={cambiar}
              autoComplete="email"
              required
            />
          </label>

          <label className="block space-y-1">
            <span className="text-sm font-medium">Contraseña</span>
            <input
              className="campo"
              type="password"
              name="password"
              value={form.password}
              onChange={cambiar}
              autoComplete={esRegistro ? 'new-password' : 'current-password'}
              minLength={esRegistro ? 6 : undefined}
              required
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
          {aviso && (
            <p
              role="status"
              className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            >
              {aviso}
            </p>
          )}

          <button
            type="submit"
            className="boton-primario w-full"
            disabled={enviando}
          >
            {enviando && <LoaderCircle className="size-4 animate-spin" />}
            {esRegistro ? 'Registrarme' : 'Ingresar'}
          </button>
        </form>
      </div>
    </main>
  )
}
