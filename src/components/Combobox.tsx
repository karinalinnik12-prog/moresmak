import { useEffect, useId, useRef, useState } from 'react'
import type { NpOption } from '../data/novaposhta'

interface Props {
  label: string
  placeholder?: string
  value: string
  options: NpOption[]
  loading?: boolean
  disabled?: boolean
  error?: string
  hint?: string
  autoComplete?: string
  onInput: (text: string) => void
  onSelect: (option: NpOption) => void
}

/** Поле з випадаючим списком підказок. Вибір мишею, а також ↑ ↓ Enter Esc. */
export default function Combobox({
  label,
  placeholder,
  value,
  options,
  loading,
  disabled,
  error,
  hint,
  autoComplete = 'off',
  onInput,
  onSelect,
}: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => setHover(0), [options])
  useEffect(() => {
    listRef.current?.children[hover]?.scrollIntoView({ block: 'nearest' })
  }, [hover])

  const pick = (o: NpOption) => {
    onSelect(o)
    setOpen(false)
  }

  const showList = open && !disabled
  return (
    <div className="field combo">
      <label htmlFor={id}>
        <span>{label}</span>
      </label>
      <input
        id={id}
        role="combobox"
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-invalid={!!error}
        autoComplete={autoComplete}
        placeholder={placeholder}
        disabled={disabled}
        value={value}
        onChange={(e) => {
          onInput(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setOpen(true)
            setHover((h) => Math.min(h + 1, options.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setHover((h) => Math.max(h - 1, 0))
          } else if (e.key === 'Enter' && showList && options[hover]) {
            e.preventDefault()
            pick(options[hover])
          } else if (e.key === 'Escape') {
            setOpen(false)
          }
        }}
      />
      {showList && (loading || options.length > 0 || hint) && (
        <ul className="combo__list" id={`${id}-list`} role="listbox" ref={listRef}>
          {loading && <li className="combo__note">Завантаження…</li>}
          {!loading && options.length === 0 && hint && <li className="combo__note">{hint}</li>}
          {options.map((o, i) => (
            <li
              key={o.id}
              role="option"
              aria-selected={i === hover}
              className={`combo__opt${i === hover ? ' is-hover' : ''}`}
              onMouseDown={(e) => {
                e.preventDefault() // не втрачати фокус до вибору
                pick(o)
              }}
              onMouseEnter={() => setHover(i)}
            >
              {o.label}
            </li>
          ))}
        </ul>
      )}
      {error && <em className="field__error">{error}</em>}
    </div>
  )
}
