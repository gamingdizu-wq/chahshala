import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { QrCode } from 'lucide-react'

export interface QrGraphicProps {
  value: string
  size?: number
  className?: string
}

/**
 * Generates and renders a real ISO/IEC 18004 QR code as an inline data-URL PNG
 * using the `qrcode` library, with a clean icon fallback while encoding.
 */
export function QrGraphic({ value, size = 148, className = '' }: QrGraphicProps) {
  const [dataUrl, setDataUrl] = useState<string>('')

  useEffect(() => {
    let active = true
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url)
      })
      .catch(() => {
        if (active) setDataUrl('')
      })
    return () => {
      active = false
    }
  }, [value, size])

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center rounded-xl bg-white text-slate-900 ${className}`}
      >
        <QrCode className="h-10 w-10 opacity-40" />
      </div>
    )
  }

  return (
    <img
      src={dataUrl}
      alt={`QR code for ${value}`}
      width={size}
      height={size}
      className={`rounded-xl bg-white p-1.5 shadow-md ${className}`}
    />
  )
}
