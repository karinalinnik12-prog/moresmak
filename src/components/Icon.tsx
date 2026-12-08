import type { ReactNode } from 'react'

const paths: Record<string, ReactNode> = {
  pin: <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Zm0-9a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />,
  calendar: <path d="M7 2v3M17 2v3M3.5 9h17M5 4.5h14A1.5 1.5 0 0 1 20.5 6v13A1.5 1.5 0 0 1 19 20.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5Z" fill="none" />,
  truck: <path d="M2 6h11v10H2zM13 9h4l3 3v4h-7M6.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" fill="none" />,
  search: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4" fill="none" />,
  heart: <path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11Z" fill="none" />,
  user: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9c0-4 3.5-6 8-6s8 2 8 6" fill="none" />,
  cart: <path d="M3 4h2.5l2 11h10l2-8H7M9.5 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" fill="none" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" fill="none" />,
  chevronDown: <path d="m6 9 6 6 6-6" fill="none" />,
  chevronLeft: <path d="m15 6-6 6 6 6" fill="none" />,
  chevronRight: <path d="m9 6 6 6-6 6" fill="none" />,
  arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" fill="none" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" />,
  telegram: <path d="M21 4 3 11l5.5 2L10 19l3-3.5 4.5 3.5L21 4Zm-12.5 9L18 7.5" fill="none" />,
  instagram: <path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm5-2.2v.01" fill="none" />,
  facebook: <path d="M14 21v-8h3l.5-3.5H14V7.5c0-1 .5-1.8 2-1.8h1.6V2.8A20 20 0 0 0 15.2 2.6C12.7 2.6 11 4.1 11 6.8v2.7H8V13h3v8" fill="none" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" fill="none" />,
  send: <path d="M21 3 3 10.5l7 2.5 2.5 7L21 3Zm-11 10 5-5" fill="none" />,
  crown: <path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8Z" />,
  bag: <path d="M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2" fill="none" />,
  close: <path d="M6 6l12 12M18 6 6 18" fill="none" />,
  viber: <path d="M12 3C7.300 3 4 5.600 4 10c0 2.400 1 4.200 2.700 5.400V20l3.100-2.300c.7.200 1.400.300 2.200.300 4.700 0 8-2.600 8-7s-3.300-7-8-7Zm-2.200 5c.2 1.800 2.200 4 4.200 4.500" fill="none" />,
  logout: <path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" fill="none" />,
}

interface Props {
  name: keyof typeof paths | string
  size?: number
  className?: string
}

export default function Icon({ name, size = 20, className }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
