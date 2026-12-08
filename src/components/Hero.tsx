import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'

interface Slide {
  id: string
  kicker: string
  title: string
  subtitle: string
  cta: string
  to: string
  emoji: string
  variant: string
}

// Слайди надалі редагуються через адмін-панель.
const slides: Slide[] = [
  {
    id: 's1',
    kicker: 'МОРЕ & СМАК',
    title: 'Свіжі морепродукти та преміальні продукти',
    subtitle: 'Якість, якій довіряють',
    cta: 'Перейти до каталогу',
    to: '/catalog',
    emoji: '🍣',
    variant: 'a',
  },
  {
    id: 's2',
    kicker: 'Вівторок і п’ятниця',
    title: 'Самовивіз у Києві, вул. Прирічна, 13',
    subtitle: 'Замовляйте онлайн, забирайте у вівторок (15:00–18:00) або п’ятницю (13:00–18:00)',
    cta: 'Обрати товари',
    to: '/catalog',
    emoji: '🦐',
    variant: 'b',
  },
  {
    id: 's3',
    kicker: 'По всій Україні',
    title: 'Доставка Новою поштою',
    subtitle: 'Охолоджена продукція у надійному пакуванні',
    cta: 'Перейти до каталогу',
    to: '/catalog',
    emoji: '📦',
    variant: 'c',
  },
]

export default function Hero() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const t = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000)
    return () => window.clearInterval(t)
  }, [paused])

  const go = (i: number) => setIndex((i + slides.length) % slides.length)

  return (
    <section
      className="hero container"
      aria-roledescription="слайдер"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slides.map((s, i) => (
        <div
          key={s.id}
          className={`hero__slide hero__slide--${s.variant}${i === index ? ' is-active' : ''}`}
          aria-hidden={i !== index}
        >
          <div className="hero__content">
            <div className="hero__kicker">
              <span className="hero__line" />
              {s.kicker}
              <span className="hero__line" />
            </div>
            <h1 className="hero__title">{s.title}</h1>
            <p className="hero__subtitle">{s.subtitle}</p>
            <Link to={s.to} className="btn btn--orange" tabIndex={i === index ? 0 : -1}>
              {s.cta} <Icon name="arrowRight" size={18} />
            </Link>
          </div>
          <div className="hero__art" aria-hidden="true">
            <span>{s.emoji}</span>
          </div>
        </div>
      ))}
      <button className="hero__arrow hero__arrow--prev" type="button" aria-label="Попередній слайд" onClick={() => go(index - 1)}>
        <Icon name="chevronLeft" size={20} />
      </button>
      <button className="hero__arrow hero__arrow--next" type="button" aria-label="Наступний слайд" onClick={() => go(index + 1)}>
        <Icon name="chevronRight" size={20} />
      </button>
      <div className="hero__dots">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={i === index ? 'is-active' : ''}
            aria-label={`Слайд ${i + 1}`}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </section>
  )
}
