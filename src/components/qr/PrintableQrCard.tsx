import { Mail, Phone } from 'lucide-react'
import { QrGraphic } from '@/components/qr/QrGraphic'

export interface PrintableQrCardProps {
  scanUrl: string
  code: string
  buildingName: string
  floorNumber: string
  officeNumber: string
  zoneLabel?: string
  supportEmail?: string
  supportPhone?: string
}

/**
 * Portrait Chahshala QR card matching the custom Chai Cup + Samosa +
 * Office Building + Desk doodles, tilted lime-green CHAHSHALA FOOD HUB band,
 * and Building / Office No. | Floor | Zone footer.
 */
export function PrintableQrCard({
  scanUrl,
  buildingName,
  floorNumber,
  officeNumber,
  zoneLabel = 'DESK',
  supportEmail = 'support@chahshala.in',
  supportPhone = '+91 98765 43210',
}: PrintableQrCardProps) {
  return (
    <div
      style={{ fontFamily: '"Plus Jakarta Sans", "Inter", system-ui, -apple-system, sans-serif' }}
      className="relative mx-auto w-full max-w-[270px] overflow-hidden rounded-xl border border-stone-200 bg-white pt-5 pb-4 text-[#344643] shadow-[0_14px_30px_rgba(0,0,0,0.12)]"
    >
      {/* Custom Chahshala Doodles (Chai Cup, Samosa, Building, Office Desk, Leaves) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 245"
        className="pointer-events-none absolute inset-x-0 top-1.5 w-full opacity-95"
        fill="none"
      >
        {/* Top-left: Steaming Chai Cup & Saucer */}
        <g transform="translate(14, 8)" stroke="#344643" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8 Q16 3 19 0 M23 8 Q21 3 24 0 M28 8 Q26 3 29 0" />
          <ellipse cx="23" cy="14" rx="13" ry="4" fill="#E6F4C7" />
          <path d="M10 14 C10 26, 36 26, 36 14" fill="#FFFFFF" />
          <path d="M36 16 C41 16, 41 22, 34 22" />
          <ellipse cx="23" cy="27" rx="16" ry="4.5" fill="#FFFFFF" />
        </g>

        {/* Top-right: Crispy Samosa */}
        <g transform="translate(202, 8)" stroke="#344643" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 4 L40 24 Q24 30 6 24 Z" fill="#F4F9E6" />
          <path d="M22 4 Q26 16 14 26" />
          <circle cx="25" cy="18" r="1" fill="#344643" />
          <circle cx="30" cy="22" r="0.9" fill="#344643" />
        </g>

        {/* Small veined leaves */}
        <g transform="translate(76, 12) rotate(-25)" stroke="#344643" strokeWidth="1">
          <path d="M0 0 Q8 -6 14 0 Q8 6 0 0 Z" fill="#84CC16" />
          <path d="M1 0 L12 0" />
        </g>
        <g transform="translate(14, 66) rotate(8)" stroke="#344643" strokeWidth="1">
          <path d="M0 0 Q9 -6 16 0 Q9 6 0 0 Z" fill="#84CC16" />
          <path d="M1 0 L14 0" />
        </g>
        <g transform="translate(232, 56) rotate(-35)" stroke="#344643" strokeWidth="1">
          <path d="M0 0 Q8 -5 14 0 Q8 5 0 0 Z" fill="#B3EA1E" />
          <path d="M1 0 L12 0" />
        </g>

        {/* Mid-left: Office Building */}
        <g transform="translate(22, 86) rotate(-8)" stroke="#344643" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="12" width="11" height="24" fill="#FFFFFF" />
          <rect x="11" y="4" width="16" height="32" fill="#F4F9E6" />
          <rect x="27" y="14" width="10" height="22" fill="#FFFFFF" />
          <line x1="19" y1="0" x2="19" y2="4" />
          <rect x="14" y="8" width="3" height="3" />
          <rect x="21" y="8" width="3" height="3" />
          <rect x="14" y="14" width="3" height="3" />
          <rect x="21" y="14" width="3" height="3" />
          <rect x="14" y="20" width="3" height="3" />
          <rect x="21" y="20" width="3" height="3" />
          <rect x="16" y="28" width="6" height="8" />
        </g>

        {/* Mid-right: Office Desk, Chair & Lamp */}
        <g transform="translate(196, 82) rotate(6)" stroke="#344643" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="10" y1="16" x2="14" y2="8" />
          <path d="M11 6 L19 4 L17 10 Z" fill="#E6F4C7" />
          <rect x="4" y="16" width="36" height="4" fill="#F4F9E6" />
          <line x1="8" y1="20" x2="8" y2="34" />
          <line x1="36" y1="20" x2="36" y2="34" />
          <rect x="20" y="10" width="12" height="14" rx="2" fill="#FFFFFF" />
          <line x1="26" y1="24" x2="26" y2="33" />
          <line x1="20" y1="33" x2="32" y2="33" />
        </g>

        {/* 4 Floating Lime-Green Leaves flanking QR */}
        <path d="M46 154 Q58 140 54 166 Q44 168 46 154 Z" fill="#B3EA1E" />
        <path d="M54 188 Q62 184 62 200 Q52 198 54 188 Z" fill="#B3EA1E" />
        <path d="M210 146 Q224 138 220 154 Q208 156 210 146 Z" fill="#B3EA1E" />
        <path d="M204 176 Q216 172 216 192 Q204 190 204 176 Z" fill="#B3EA1E" />
      </svg>

      {/* Top Contact Header */}
      <div className="relative z-10 flex flex-col items-center gap-0.5 px-8 text-center">
        <span className="inline-flex h-5 w-7 items-center justify-center rounded bg-[#344643] text-white">
          <Mail className="h-3.5 w-3.5" />
        </span>
        <p className="text-[11px] font-semibold text-[#344643]">{supportEmail}</p>
        <Phone className="mt-1 h-4 w-4 text-[#344643]" />
        <p className="text-[11px] font-semibold text-[#344643]">{supportPhone}</p>
      </div>

      {/* Centered Floating QR Code */}
      <div className="relative z-10 mt-5 flex justify-center px-6">
        <QrGraphic
          value={scanUrl}
          size={128}
          className="!p-0 !shadow-none !rounded-none"
        />
      </div>

      {/* Tilted Lime-Green Banner: CHAHSHALA FOOD HUB */}
      <div className="relative z-10 mt-4 -mx-4 -rotate-3 bg-[#B3EA1E] px-6 py-2.5 text-center shadow-sm">
        <p className="font-display text-xl font-black uppercase tracking-wider text-[#344643] leading-none">
          CHAHSHALA
        </p>
        <p className="mt-1 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#344643]">
          FOOD HUB
        </p>
      </div>

      {/* Bottom Location Details */}
      <div className="relative z-10 mt-3.5 space-y-1 px-3 text-center text-[#344643]">
        <p className="text-xs font-extrabold uppercase tracking-wide">
          {buildingName}
        </p>
        <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#344643]">
          OFFICE NO. {officeNumber} | FLOOR {floorNumber} | {zoneLabel}
        </p>
      </div>
    </div>
  )
}
