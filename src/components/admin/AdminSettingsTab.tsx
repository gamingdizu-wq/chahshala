import { useState, type FormEvent } from 'react'
import { PauseCircle, PlayCircle, Settings } from 'lucide-react'
import { useOrdering } from '@/context/ordering-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'

export function AdminSettingsTab() {
  const { businessConfig, updateBusinessConfig } = useOrdering()

  const [brandName, setBrandName] = useState(businessConfig.brandName)
  const [minOrder, setMinOrder] = useState(String(businessConfig.minimumOrderAmount))
  const [taxRate, setTaxRate] = useState(String(businessConfig.taxRatePercent))
  const [openHours, setOpenHours] = useState(businessConfig.openHoursLabel)
  const [whatsappNumber, setWhatsappNumber] = useState(
    businessConfig.whatsappBusinessNumber,
  )
  const [supportEmail, setSupportEmail] = useState(businessConfig.supportEmail)
  const [heroOfferPrefix, setHeroOfferPrefix] = useState(
    businessConfig.heroOfferPrefix ?? 'Up to',
  )
  const [heroOfferHighlight, setHeroOfferHighlight] = useState(
    businessConfig.heroOfferHighlight ?? '30% OFF',
  )
  const [heroImageUrl, setHeroImageUrl] = useState(
    businessConfig.heroImageUrl ?? '/images/hero-burger.png',
  )
  const [heroImageScale, setHeroImageScale] = useState(
    String(businessConfig.heroImageScale ?? 100),
  )
  const [heroImageOffsetX, setHeroImageOffsetX] = useState(
    String(businessConfig.heroImageOffsetX ?? 0),
  )
  const [heroImageOffsetY, setHeroImageOffsetY] = useState(
    String(businessConfig.heroImageOffsetY ?? 0),
  )
  const [promoBannerEnabled, setPromoBannerEnabled] = useState(
    businessConfig.promoBannerEnabled ?? true,
  )
  const [promoBannerBadge, setPromoBannerBadge] = useState(
    businessConfig.promoBannerBadge ?? 'Limited First-Order Offer',
  )
  const [promoBannerTitlePrefix, setPromoBannerTitlePrefix] = useState(
    businessConfig.promoBannerTitlePrefix ?? 'Get',
  )
  const [promoBannerHighlight, setPromoBannerHighlight] = useState(
    businessConfig.promoBannerHighlight ?? '50% OFF',
  )
  const [promoBannerTitleSuffix, setPromoBannerTitleSuffix] = useState(
    businessConfig.promoBannerTitleSuffix ?? 'on Your First Order!',
  )
  const [promoBannerDescription, setPromoBannerDescription] = useState(
    businessConfig.promoBannerDescription ??
      'Freshly cooked office bowls, artisan cold-pressed drinks, and executive combos delivered warm to your tower desk within 30 minutes.',
  )
  const [promoBannerCtaLabel, setPromoBannerCtaLabel] = useState(
    businessConfig.promoBannerCtaLabel ?? 'Claim 50% OFF Now',
  )
  const [promoBannerCode, setPromoBannerCode] = useState(
    businessConfig.promoBannerCode ?? 'OFFICE15',
  )
  const [promoBannerPrimaryImage, setPromoBannerPrimaryImage] = useState(
    businessConfig.promoBannerPrimaryImage ?? '/images/paneer-bowl.png',
  )
  const [promoBannerSecondaryImage, setPromoBannerSecondaryImage] = useState(
    businessConfig.promoBannerSecondaryImage ?? '/images/orange-juice.png',
  )
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const HERO_IMAGE_PRESETS = [
    { label: 'Burger & Fries', url: '/images/hero-burger.png' },
    { label: 'Paneer Bowl', url: '/images/paneer-bowl.png' },
    { label: 'Dum Biryani', url: '/images/dum-biryani.png' },
    { label: 'Pizza Slice', url: '/images/pizza-slice.png' },
    { label: 'Croissant & Brew', url: '/images/croissant-cold-brew.png' },
  ]

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    updateBusinessConfig({
      brandName: brandName.trim() || businessConfig.brandName,
      minimumOrderAmount: Math.max(0, Number(minOrder) || 0),
      taxRatePercent: Math.max(0, Number(taxRate) || 0),
      openHoursLabel: openHours.trim(),
      whatsappBusinessNumber: whatsappNumber.trim(),
      supportEmail: supportEmail.trim(),
      heroOfferPrefix: heroOfferPrefix.trim(),
      heroOfferHighlight: heroOfferHighlight.trim(),
      heroImageUrl: heroImageUrl.trim() || '/images/hero-burger.png',
      heroImageScale: Math.min(150, Math.max(60, Number(heroImageScale) || 100)),
      heroImageOffsetX: Math.min(120, Math.max(-120, Number(heroImageOffsetX) || 0)),
      heroImageOffsetY: Math.min(80, Math.max(-80, Number(heroImageOffsetY) || 0)),
      promoBannerEnabled,
      promoBannerBadge: promoBannerBadge.trim() || 'Limited First-Order Offer',
      promoBannerTitlePrefix: promoBannerTitlePrefix.trim(),
      promoBannerHighlight: promoBannerHighlight.trim(),
      promoBannerTitleSuffix: promoBannerTitleSuffix.trim(),
      promoBannerDescription: promoBannerDescription.trim(),
      promoBannerCtaLabel: promoBannerCtaLabel.trim() || 'Order Now',
      promoBannerCode: promoBannerCode.trim().toUpperCase(),
      promoBannerPrimaryImage: promoBannerPrimaryImage.trim() || '/images/paneer-bowl.png',
      promoBannerSecondaryImage: promoBannerSecondaryImage.trim() || '/images/orange-juice.png',
    })
    setSavedNotice('Business settings updated across storefront & checkout.')
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <GlassCard className="lg:col-span-7 space-y-5">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-violet-400" />
          <h2 className="font-display text-xl font-bold">
            Storefront, Tax &amp; Pricing Settings
          </h2>
        </div>

        {savedNotice && (
          <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
            {savedNotice}
          </p>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <GlassInput
              label="Brand Display Name"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
            />
            <GlassInput
              label="Operating Hours Label"
              value={openHours}
              onChange={(e) => setOpenHours(e.target.value)}
            />
            <GlassInput
              label="Minimum Order Amount (INR)"
              type="number"
              min={0}
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
            />
            <GlassInput
              label="GST Tax Rate (%)"
              type="number"
              step="0.5"
              min={0}
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
            />
            <GlassInput
              label="WhatsApp Business Number"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
            />
            <GlassInput
              label="Support Email"
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
            />
          </div>

          <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-soft)]/50 p-4 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Storefront Hero Visual & Offer Badge
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Customize the floating offer badge and hero dish photo shown on the homepage.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <GlassInput
                label="Hero Offer Prefix"
                placeholder="e.g. Up to"
                value={heroOfferPrefix}
                onChange={(e) => setHeroOfferPrefix(e.target.value)}
              />
              <GlassInput
                label="Hero Offer Highlight"
                placeholder="e.g. 30% OFF (leave blank to hide)"
                value={heroOfferHighlight}
                onChange={(e) => setHeroOfferHighlight(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <GlassInput
                  label="Hero Image URL"
                  placeholder="/images/hero-burger.png"
                  value={heroImageUrl}
                  onChange={(e) => setHeroImageUrl(e.target.value)}
                />
              </div>
              <img
                src={heroImageUrl.trim() || '/images/hero-burger.png'}
                alt="Hero preview"
                className="h-12 w-16 rounded-xl object-contain p-0.5 drop-shadow-[0_6px_10px_rgba(68,38,16,0.16)]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {HERO_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setHeroImageUrl(preset.url)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    heroImageUrl.trim() === preset.url
                      ? 'bg-[#D14836] text-white'
                      : 'border border-[var(--glass-border)] bg-white/70 text-[var(--text-secondary)] hover:border-[#D14836]/40 dark:bg-white/5'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 pt-2 sm:grid-cols-3">
              <GlassInput
                label="Hero Image Size (%)"
                type="number"
                min={60}
                max={150}
                value={heroImageScale}
                onChange={(e) => setHeroImageScale(e.target.value)}
              />
              <GlassInput
                label="Hero Position X (px)"
                type="number"
                min={-120}
                max={120}
                value={heroImageOffsetX}
                onChange={(e) => setHeroImageOffsetX(e.target.value)}
              />
              <GlassInput
                label="Hero Position Y (px)"
                type="number"
                min={-80}
                max={80}
                value={heroImageOffsetY}
                onChange={(e) => setHeroImageOffsetY(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setHeroImageScale('100')
                  setHeroImageOffsetX('0')
                  setHeroImageOffsetY('0')
                }}
                className="text-xs font-semibold text-[#D14836] hover:underline cursor-pointer"
              >
                Reset Size &amp; Position
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-soft)]/50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Limited First-Order Offer Banner
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Edit the green promotional offer banner displayed above Today&apos;s Special Offers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPromoBannerEnabled((v) => !v)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  promoBannerEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'border border-[var(--border-glass)] bg-white text-[var(--text-secondary)]'
                }`}
              >
                {promoBannerEnabled ? 'Banner Visible' : 'Banner Hidden'}
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <GlassInput
                label="Offer Banner Badge"
                value={promoBannerBadge}
                onChange={(e) => setPromoBannerBadge(e.target.value)}
              />
              <GlassInput
                label="Offer Banner Code"
                placeholder="e.g. OFFICE15"
                value={promoBannerCode}
                onChange={(e) => setPromoBannerCode(e.target.value.toUpperCase())}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <GlassInput
                label="Banner Title Prefix"
                value={promoBannerTitlePrefix}
                onChange={(e) => setPromoBannerTitlePrefix(e.target.value)}
              />
              <GlassInput
                label="Banner Highlight"
                value={promoBannerHighlight}
                onChange={(e) => setPromoBannerHighlight(e.target.value)}
              />
              <GlassInput
                label="Banner Title Suffix"
                value={promoBannerTitleSuffix}
                onChange={(e) => setPromoBannerTitleSuffix(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <GlassInput
                label="Banner Description"
                value={promoBannerDescription}
                onChange={(e) => setPromoBannerDescription(e.target.value)}
              />
              <GlassInput
                label="Banner Button Text"
                value={promoBannerCtaLabel}
                onChange={(e) => setPromoBannerCtaLabel(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <GlassInput
                label="Banner Primary Image URL"
                value={promoBannerPrimaryImage}
                onChange={(e) => setPromoBannerPrimaryImage(e.target.value)}
              />
              <GlassInput
                label="Banner Secondary Image URL"
                value={promoBannerSecondaryImage}
                onChange={(e) => setPromoBannerSecondaryImage(e.target.value)}
              />
            </div>
          </div>

          <Button type="submit" variant="primary">
            Save Business Settings
          </Button>
        </form>
      </GlassCard>

      <GlassCard variant="accent" className="lg:col-span-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold">Live Ordering Controls</h3>
          <Badge variant={businessConfig.isOrderingPaused ? 'danger' : 'success'}>
            {businessConfig.isOrderingPaused ? 'Ordering Paused' : 'Accepting Orders'}
          </Badge>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Pause incoming orders immediately during kitchen overload or maintenance. Checkout
          will enforce this rule automatically.
        </p>

        <Button
          type="button"
          variant={businessConfig.isOrderingPaused ? 'brand' : 'danger'}
          size="lg"
          className="w-full"
          onClick={() =>
            updateBusinessConfig({
              isOrderingPaused: !businessConfig.isOrderingPaused,
            })
          }
        >
          {businessConfig.isOrderingPaused ? (
            <>
              <PlayCircle className="h-4 w-4" />
              Resume Storefront Ordering
            </>
          ) : (
            <>
              <PauseCircle className="h-4 w-4" />
              Pause Storefront Ordering
            </>
          )}
        </Button>

        <label className="flex items-center justify-between rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5 text-xs cursor-pointer">
          <div>
            <p className="font-semibold">Allow Guest Checkout</p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Let corporate employees order without mandatory sign-in
            </p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(businessConfig.allowGuestCheckout ?? true)}
            onChange={(e) =>
              updateBusinessConfig({ allowGuestCheckout: e.target.checked })
            }
            className="h-4 w-4 accent-orange-500"
          />
        </label>
      </GlassCard>
    </div>
  )
}
