import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  MapPin,
  QrCode,
  ScanLine,
} from 'lucide-react'
import { useOrdering } from '@/context/ordering-context'
import type { Product } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { PageTransition } from '@/components/ui/states'
import { ProductCard } from '@/components/ordering/ProductCard'
import { ProductDetailModal } from '@/components/ordering/ProductDetailModal'
import { QrGraphic } from '@/components/qr/QrGraphic'

export function QrOrderingPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    qrCodes,
    activeQrCode,
    activateQrCode,
    clearActiveQrCode,
    products,
  } = useOrdering()

  const codeParam = searchParams.get('code')?.trim() ?? ''
  const [manualCode, setManualCode] = useState(codeParam)
  const [scanError, setScanError] = useState<string | null>(null)
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null)

  const scannedMatch = useMemo(() => {
    if (!codeParam) return null
    return (
      qrCodes.find((q) => q.code.toUpperCase() === codeParam.toUpperCase()) ?? null
    )
  }, [qrCodes, codeParam])

  const isInvalidOrDisabled = Boolean(
    codeParam && (!scannedMatch || !scannedMatch.isActive),
  )

  const confirmedQr =
    activeQrCode &&
    (!codeParam || activeQrCode.code.toUpperCase() === codeParam.toUpperCase())
      ? activeQrCode
      : null

  const availableProducts = useMemo(
    () => products.filter((p) => p.isAvailable && p.stockQuantity > 0),
    [products],
  )

  const handleScanCode = (codeToScan: string) => {
    const trimmed = codeToScan.trim().toUpperCase()
    if (!trimmed) return
    setSearchParams({ code: trimmed }, { replace: true })
    const res = activateQrCode(trimmed)
    if (!res.ok) {
      setScanError(res.error ?? 'Invalid QR code.')
    } else {
      setScanError(null)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    handleScanCode(manualCode)
  }

  return (
    <PageTransition className="space-y-8">
      {/* Header & Scanner Input */}
      <GlassCard variant="elevated" glowBorder className="space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <Badge variant="brand">
              <QrCode className="h-3 w-3" />
              QR Desk &amp; Office Ordering
            </Badge>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold">
              Scan Office QR Code to Order
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              Automatically identifies your building, tower, floor, and desk or meeting room.
            </p>
          </div>

          {confirmedQr && (
            <Button type="button" variant="outline" size="sm" onClick={clearActiveQrCode}>
              Switch QR Location
            </Button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <GlassInput
              label="Enter or Scan QR Code Token"
              placeholder="e.g. QR-TOWERA-F12-D42"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              leftIcon={<ScanLine className="h-4 w-4" />}
            />
          </div>
          <Button type="submit" variant="primary" size="lg">
            Validate &amp; Lock Location
          </Button>
        </form>

        {/* Invalid / Disabled QR Alert */}
        {(scanError || isInvalidOrDisabled) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-400"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {scanError ??
                (!scannedMatch
                  ? `QR code "${codeParam}" is not registered.`
                  : `QR code "${scannedMatch.code}" has been disabled by an administrator.`)}
            </span>
          </div>
        )}

        {/* Detected Location Confirmation Card */}
        {scannedMatch && scannedMatch.isActive && (
          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <QrGraphic
                value={`${typeof window !== 'undefined' ? window.location.origin : ''}/qr-order?code=${scannedMatch.code}`}
                size={84}
              />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={confirmedQr ? 'success' : 'accent'}>
                    {confirmedQr ? 'Location Confirmed' : 'QR Detected'}
                  </Badge>
                  <span className="font-mono text-xs font-bold">{scannedMatch.code}</span>
                </div>
                <p className="font-display text-lg font-bold">{scannedMatch.label}</p>
                <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <MapPin className="h-3.5 w-3.5 text-orange-400" />
                  {scannedMatch.buildingName} • {scannedMatch.towerName} • Floor{' '}
                  {scannedMatch.floorNumber} • {scannedMatch.officeNumber}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {!confirmedQr ? (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => handleScanCode(scannedMatch.code)}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Office Location
                </Button>
              ) : (
                <Button asChild variant="primary">
                  <Link to="/checkout">
                    Proceed to Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Quick Demo QR Presets */}
        <div className="space-y-2 border-t border-[var(--border-glass)] pt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Active Building &amp; Desk QR Codes (Tap to Simulate Scan)
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {qrCodes
              .filter((q) => q.isActive)
              .slice(0, 6)
              .map((qr) => (
                <button
                  key={qr.id}
                  type="button"
                  onClick={() => {
                    setManualCode(qr.code)
                    handleScanCode(qr.code)
                  }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-left text-xs transition hover:border-violet-400/50 cursor-pointer"
                >
                  <div>
                    <p className="font-display font-bold">{qr.label}</p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                      <Building2 className="h-3 w-3 text-orange-400" />
                      {qr.buildingName} • Fl {qr.floorNumber}
                    </p>
                  </div>
                  <Badge variant="brand">Scan</Badge>
                </button>
              ))}
          </div>
        </div>
      </GlassCard>

      {/* Available Products Ready to Order for Scanned Location */}
      <section aria-labelledby="qr-menu-heading" className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="qr-menu-heading" className="font-display text-2xl font-bold">
              Available Now {confirmedQr ? `for ${confirmedQr.buildingName}` : ''}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Showing {availableProducts.length} in-stock items ready for immediate desk or
              room delivery.
            </p>
          </div>
          <Button asChild variant="glass" size="sm">
            <Link to="/menu">Open Full Filterable Menu</Link>
          </Button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {availableProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onInspect={setInspectedProduct}
            />
          ))}
        </div>
      </section>

      <ProductDetailModal
        product={inspectedProduct}
        onClose={() => setInspectedProduct(null)}
      />
    </PageTransition>
  )
}
