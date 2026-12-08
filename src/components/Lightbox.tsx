import { useCallback, useEffect } from 'react'

interface Props {
  images: string[]
  index: number
  alt: string
  onChange: (index: number) => void
  onClose: () => void
}

/** Повноекранний перегляд фото: Esc закриває, ←/→ перемикають. */
export default function Lightbox({ images, index, alt, onChange, onClose }: Props) {
  const many = images.length > 1
  const prev = useCallback(() => onChange((index - 1 + images.length) % images.length), [index, images.length, onChange])
  const next = useCallback(() => onChange((index + 1) % images.length), [index, images.length, onChange])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (many && e.key === 'ArrowLeft') prev()
      else if (many && e.key === 'ArrowRight') next()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [many, prev, next, onClose])

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Перегляд фото" onClick={onClose}>
      <button type="button" className="lightbox__close" aria-label="Закрити" onClick={onClose}>
        ✕
      </button>
      {many && (
        <button
          type="button"
          className="lightbox__nav lightbox__nav--prev"
          aria-label="Попереднє фото"
          onClick={(e) => {
            e.stopPropagation()
            prev()
          }}
        >
          ‹
        </button>
      )}
      <img src={images[index]} alt={alt} className="lightbox__img" onClick={(e) => e.stopPropagation()} />
      {many && (
        <button
          type="button"
          className="lightbox__nav lightbox__nav--next"
          aria-label="Наступне фото"
          onClick={(e) => {
            e.stopPropagation()
            next()
          }}
        >
          ›
        </button>
      )}
      {many && (
        <div className="lightbox__count">
          {index + 1} / {images.length}
        </div>
      )}
    </div>
  )
}
