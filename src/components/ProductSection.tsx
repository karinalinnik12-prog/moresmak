import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { Product } from '../data/types'
import ProductCard from './ProductCard'
import Icon from './Icon'

interface Props {
  title: string
  icon: string
  moreTo: string
  products: Product[]
  aside?: ReactNode
}

export default function ProductSection({ title, icon, moreTo, products, aside }: Props) {
  return (
    <section className={`container section${aside ? '' : ' section--full'}`}>
      <div className="section__main">
        <div className="section__head">
          <h2 className="section__title">
            <span className="section__icon" aria-hidden="true">
              {icon}
            </span>
            {title}
          </h2>
          <Link to={moreTo} className="section__more">
            Переглянути всі <Icon name="arrowRight" size={14} />
          </Link>
        </div>
        <div className="grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
      {aside && <aside className="section__aside">{aside}</aside>}
    </section>
  )
}
