import { Link } from 'react-router-dom'

export interface Crumb {
  label: string
  to?: string
}

export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav className="crumbs" aria-label="Навігаційний ланцюжок">
      <Link to="/">Головна</Link>
      {items.map((c, i) => (
        <span key={i} className="crumbs__item">
          <span className="crumbs__sep" aria-hidden="true">
            /
          </span>
          {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
        </span>
      ))}
    </nav>
  )
}
