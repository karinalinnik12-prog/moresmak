import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs'
import { useAuth } from '../auth/AuthContext'
import { normalizePhone } from '../utils/phone'

type Mode = 'login' | 'register' | 'forgot'

interface Errors {
  name?: string
  phone?: string
  email?: string
  password?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { user, loading, configured, signIn, signUp, sendReset } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/account" replace />

  const switchMode = (m: Mode) => {
    setMode(m)
    setErrors({})
    setFormError('')
    setInfo('')
  }

  const validate = (): Errors => {
    const e: Errors = {}
    if (mode === 'register') {
      if (name.trim().length < 2) e.name = 'Вкажіть ім’я'
      if (!normalizePhone(phone)) e.phone = 'Введіть номер у форматі 0XX XXX XX XX'
    }
    if (!EMAIL_RE.test(email.trim())) e.email = 'Введіть правильну адресу пошти'
    if (mode !== 'forgot') {
      if (mode === 'register' ? password.length < 8 : password.length < 1) {
        e.password = mode === 'register' ? 'Пароль має містити щонайменше 8 символів' : 'Введіть пароль'
      }
    }
    return e
  }

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    setFormError('')
    setInfo('')
    if (Object.keys(e).length > 0) return

    setBusy(true)
    try {
      if (mode === 'login') {
        const r = await signIn(email, password)
        if (r.error) return setFormError(r.error)
        navigate('/account', { replace: true })
      } else if (mode === 'register') {
        const r = await signUp({ name, phone: normalizePhone(phone)!, email, password })
        if (r.error) return setFormError(r.error)
        if (r.confirm) return setInfo('Ми надіслали лист для підтвердження пошти. Перейдіть за посиланням у листі, а потім увійдіть.')
        navigate('/account', { replace: true })
      } else {
        const r = await sendReset(email)
        if (r.error) return setFormError(r.error)
        setInfo('Якщо така пошта зареєстрована, ми надіслали лист із посиланням для нового пароля.')
      }
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'login' ? 'Вхід' : mode === 'register' ? 'Реєстрація' : 'Відновлення пароля'

  return (
    <div className="container auth">
      <Breadcrumbs items={[{ label: title }]} />
      <h1 className="catalog__title">{title}</h1>
      {!configured ? (
        <p className="panel">Вхід тимчасово недоступний.</p>
      ) : (
        <form className="panel auth__form" onSubmit={onSubmit} noValidate>
          {mode !== 'forgot' && (
            <div className="auth__tabs" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'is-active' : ''} onClick={() => switchMode('login')}>
                Вхід
              </button>
              <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'is-active' : ''} onClick={() => switchMode('register')}>
                Реєстрація
              </button>
            </div>
          )}

          {mode === 'register' && (
            <>
              <label className="field">
                <span>Ім’я *</span>
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} />
                {errors.name && <em className="field__error">{errors.name}</em>}
              </label>
              <label className="field">
                <span>Телефон *</span>
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="0XX XXX XX XX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  aria-invalid={!!errors.phone}
                />
                {errors.phone && <em className="field__error">{errors.phone}</em>}
              </label>
            </>
          )}

          <label className="field">
            <span>Електронна пошта *</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              aria-invalid={!!errors.email}
            />
            {errors.email && <em className="field__error">{errors.email}</em>}
          </label>

          {mode !== 'forgot' && (
            <label className="field">
              <span>Пароль *</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                aria-invalid={!!errors.password}
              />
              {errors.password && <em className="field__error">{errors.password}</em>}
            </label>
          )}

          {formError && (
            <p className="field__error" role="alert">
              {formError}
            </p>
          )}
          {info && (
            <p className="auth__info" role="status">
              {info}
            </p>
          )}

          <button type="submit" className="btn btn--orange btn--wide" disabled={busy}>
            {busy ? 'Зачекайте…' : mode === 'login' ? 'Увійти' : mode === 'register' ? 'Зареєструватися' : 'Надіслати лист'}
          </button>

          {mode === 'login' && (
            <button type="button" className="auth__link" onClick={() => switchMode('forgot')}>
              Забули пароль?
            </button>
          )}
          {mode === 'forgot' && (
            <button type="button" className="auth__link" onClick={() => switchMode('login')}>
              « Назад до входу
            </button>
          )}
        </form>
      )}
    </div>
  )
}
