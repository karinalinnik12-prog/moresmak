import viberSvg from '../assets/viber.svg'

/** Логотип Viber (фіолетова бульбашка з трубкою) на білому колі, щоб було видно на будь-якому тлі. */
export default function ViberLogo({ size = 20 }: { size?: number }) {
  return (
    <span className="viber-logo" style={{ width: size, height: size }} aria-hidden="true">
      <img src={viberSvg} alt="" />
    </span>
  )
}
