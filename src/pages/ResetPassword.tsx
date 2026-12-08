import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs'
import { useAuth } from '../auth/AuthContext'

export default function ResetPassword() {
  const { recovery, loading, setPassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPasswordValue] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault()
    setError('')
    if (password.length < 8) return setError('Пароль має містити щонайменше 8 символів')
    setBusy(true)
    const r = await setPassword(password)
    setBusy(false)
    if (r.error) return setError(r.error)
    navigate('/account', { replace: true })
  }

  return (
    <div className="container auth">
      <Breadcrumbs items={[{ label: 'Новий пароль' }]} />
      <h1 className="catalog__title">Новий пароль</h1>
      {loading ? null : recovery ? (
        <form className="panel auth__form" onSubmit={onSubmit} noValidate>
          <label className="field">
            <span>Новий пароль *</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPasswordValue(e.target.value)}
              autoComplete="new-password"
              aria-invalid={!!error}
            />
          </label>
          {error && (
            <p className="field__error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn--orange btn--wide" disabled={busy}>
            {busy ? 'Зачекайте…' : 'Зберегти пароль'}
          </button>
        </form>
      ) : (
        <div className="panel auth__form">
          <p>Посилання недійсне або застаріло. Запросіть новий лист для відновлення пароля.</p>
          <Link to="/login" className="btn btn--navy">
            До входу
          </Link>
        </div>
      )}
    </div>
  )
}
