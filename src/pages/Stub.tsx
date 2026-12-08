import { Link } from 'react-router-dom'

// Тимчасова сторінка для розділів, які реалізуються на наступних етапах.
export default function Stub() {
  return (
    <section className="container stub">
      <h1>Розділ у розробці</h1>
      <p>Ця сторінка з’явиться на одному з наступних етапів.</p>
      <Link to="/" className="btn btn--navy">
        На головну
      </Link>
    </section>
  )
}
