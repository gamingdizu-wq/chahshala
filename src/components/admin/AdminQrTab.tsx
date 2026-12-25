import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart3,
  Building2,
  Check,
  Download,
  ExternalLink,
  Layers,
  Pencil,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ScanLine,
  Trash2,
  X,
} from 'lucide-react'
import { useOrdering } from '@/context/ordering-context'
import { formatCurrency } from '@/lib/utils'
import type { Building, DeliveryMode, QrZoneType } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { downloadPrintableQrPng, printQrCard } from '@/lib/qr-utils'
import { PrintableQrCard } from '@/components/qr/PrintableQrCard'

const ZONE_LABELS: Record<QrZoneType, string> = {
  desk: 'Desk',
  office: 'Office Suite',
  reception: 'Reception',
  meeting_room: 'Meeting Room',
  floor: 'Floor Lobby',
  tower: 'Tower Entrance',
  building: 'Building Main',
}

export function AdminQrTab() {
  const {
    businessConfig,
    buildings,
    upsertBuilding,
    deleteBuilding,
    qrCodes,
    createQrCode,
    bulkGenerateQrCodes,
    toggleQrCodeActive,
    regenerateQrCodeToken,
    deleteQrCode,
  } = useOrdering()

  // Single QR Form
  const [buildingId, setBuildingId] = useState(buildings[0]?.id ?? '')
  const [floorNumber, setFloorNumber] = useState(
    String(buildings[0]?.floors[0] ?? '1'),
  )
  const [zoneType, setZoneType] = useState<QrZoneType>('desk')
  const [officeNumber, setOfficeNumber] = useState('')
  const [label, setLabel] = useState('')
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('desk')

  // Bulk QR Form
  const [bulkPrefix, setBulkPrefix] = useState('DESK')
  const [bulkStart, setBulkStart] = useState('1')
  const [bulkCount, setBulkCount] = useState('4')
  const [notice, setNotice] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Building Edit / Add state for QR Codes
  const [editingBuildingId, setEditingBuildingId] = useState<string | null>(null)
  const [editBldName, setEditBldName] = useState('')
  const [editBldTower, setEditBldTower] = useState('')
  const [editBldFloors, setEditBldFloors] = useState('')
  const [showAddBuilding, setShowAddBuilding] = useState(false)
  const [newBldName, setNewBldName] = useState('')
  const [newBldTower, setNewBldTower] = useState('')
  const [newBldFloors, setNewBldFloors] = useState('1, 2, 3, 4')

  const selectedBuilding =
    buildings.find((b) => b.id === buildingId) ?? buildings[0]

  const parseFloors = (raw: string): number[] => {
    const nums = raw
      .split(',')
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0)
    return nums.length > 0 ? Array.from(new Set(nums)).sort((a, b) => a - b) : [1]
  }

  const handleStartEditBuilding = (b: Building) => {
    setEditingBuildingId(b.id)
    setEditBldName(b.name)
    setEditBldTower(b.towerName)
    setEditBldFloors(b.floors.join(', '))
    setErrorMsg(null)
  }

  const handleSaveBuilding = (b: Building) => {
    if (!editBldName.trim()) return
    upsertBuilding({
      ...b,
      name: editBldName.trim(),
      towerName: editBldTower.trim() || b.towerName,
      floors: parseFloors(editBldFloors),
    })
    setEditingBuildingId(null)
    setErrorMsg(null)
    setNotice(`Updated building "${editBldName.trim()}" across QR codes.`)
  }

  const handleAddBuilding = (e: FormEvent) => {
    e.preventDefault()
    if (!newBldName.trim()) return
    const id = `bld-${Date.now().toString(36)}`
    const base = buildings[0]
    const created: Building = {
      id,
      name: newBldName.trim(),
      towerName: newBldTower.trim() || 'Main Tower',
      businessPark: base?.businessPark ?? 'Cyber Park',
      floors: parseFloors(newBldFloors),
      deliveryFee: base?.deliveryFee ?? 0,
      isDeliveryAvailable: true,
      estimatedTransitMinutes: base?.estimatedTransitMinutes ?? 12,
      kitchenName: base?.kitchenName ?? 'Central Kitchen',
      kitchenCapacityPerSlot: base?.kitchenCapacityPerSlot ?? 20,
      openHours: base?.openHours ?? '08:00 - 20:00',
      priceAdjustmentPercent: base?.priceAdjustmentPercent ?? 0,
    }
    upsertBuilding(created)
    setBuildingId(created.id)
    setFloorNumber(String(created.floors[0] ?? 1))
    setNewBldName('')
    setNewBldTower('')
    setNewBldFloors('1, 2, 3, 4')
    setShowAddBuilding(false)
    setErrorMsg(null)
    setNotice(`Added building "${created.name}" for QR code generation.`)
  }

  const handleDeleteBuilding = (b: Building) => {
    const res = deleteBuilding(b.id)
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not delete building.')
      return
    }
    if (buildingId === b.id) {
      const remaining = buildings.find((item) => item.id !== b.id)
      if (remaining) {
        setBuildingId(remaining.id)
        setFloorNumber(String(remaining.floors[0] ?? 1))
      }
    }
    setErrorMsg(null)
    setNotice(`Deleted building "${b.name}" and its associated QR codes.`)
  }

  const analytics = useMemo(() => {
    const totalScans = qrCodes.reduce((s, q) => s + q.scanCount, 0)
    const totalOrders = qrCodes.reduce((s, q) => s + q.orderCount, 0)
    const totalRevenue = qrCodes.reduce((s, q) => s + q.revenueTotal, 0)
    const activeCount = qrCodes.filter((q) => q.isActive).length
    const conversionRate =
      totalScans > 0 ? Math.round((totalOrders / totalScans) * 1000) / 10 : 0
    return { totalScans, totalOrders, totalRevenue, activeCount, conversionRate }
  }, [qrCodes])

  const getScanUrl = (code: string) => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://aetherbite.app'
    return `${origin}/qr-order?code=${encodeURIComponent(code)}`
  }

  const handleCreateSingle = (e: FormEvent) => {
    e.preventDefault()
    if (!selectedBuilding) return
    const created = createQrCode({
      buildingId: selectedBuilding.id,
      floorNumber,
      officeNumber,
      zoneType,
      label,
      deliveryMode,
    })
    setOfficeNumber('')
    setLabel('')
    setErrorMsg(null)
    setNotice(`Generated QR code ${created.code} for ${created.label}.`)
  }

  const handleBulkCreate = (e: FormEvent) => {
    e.preventDefault()
    if (!selectedBuilding) return
    const created = bulkGenerateQrCodes({
      buildingId: selectedBuilding.id,
      floorNumber,
      zoneType,
      prefix: bulkPrefix || 'DESK',
      startNumber: Number(bulkStart) || 1,
      count: Number(bulkCount) || 4,
      deliveryMode,
    })
    setErrorMsg(null)
    setNotice(`Bulk-generated ${created.length} QR codes for ${selectedBuilding.name}.`)
  }

  return (
    <div className="space-y-6">
      {/* Analytics KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard variant="elevated" glowBorder className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active QR Locations</span>
            <QrCode className="h-4 w-4 text-violet-400" />
          </div>
          <p className="font-mono text-2xl font-bold">
            {analytics.activeCount} / {qrCodes.length}
          </p>
        </GlassCard>

        <GlassCard className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total QR Scans</span>
            <ScanLine className="h-4 w-4 text-blue-400" />
          </div>
          <p className="font-mono text-2xl font-bold">{analytics.totalScans}</p>
        </GlassCard>

        <GlassCard className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>QR Orders &amp; Conversion</span>
            <BarChart3 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-mono text-2xl font-bold">
            {analytics.totalOrders}{' '}
            <span className="text-sm text-emerald-400">({analytics.conversionRate}%)</span>
          </p>
        </GlassCard>

        <GlassCard className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>QR Attributed Revenue</span>
            <Layers className="h-4 w-4 text-orange-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-orange-400">
            {formatCurrency(analytics.totalRevenue)}
          </p>
        </GlassCard>
      </div>

      {notice && (
        <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-400">
          {notice}
        </p>
      )}

      {errorMsg && (
        <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-400">
          {errorMsg}
        </p>
      )}

      {/* Editable / Deletable QR Buildings */}
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-orange-400" />
            <h2 className="font-display text-lg font-bold">QR Buildings ({buildings.length})</h2>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowAddBuilding((v) => !v)}
          >
            <Plus className="h-3.5 w-3.5" />
            {showAddBuilding ? 'Cancel' : 'Add Building'}
          </Button>
        </div>

        {showAddBuilding && (
          <form onSubmit={handleAddBuilding} className="grid gap-3 rounded-xl border border-[var(--border-glass)] p-3 sm:grid-cols-4">
            <GlassInput
              placeholder="Building name (e.g. Tower D)"
              value={newBldName}
              onChange={(e) => setNewBldName(e.target.value)}
              required
            />
            <GlassInput
              placeholder="Tower / Wing"
              value={newBldTower}
              onChange={(e) => setNewBldTower(e.target.value)}
            />
            <GlassInput
              placeholder="Floors (e.g. 1, 2, 3)"
              value={newBldFloors}
              onChange={(e) => setNewBldFloors(e.target.value)}
            />
            <Button type="submit" variant="primary" size="sm" className="h-11">
              <Plus className="h-3.5 w-3.5" />
              Save Building
            </Button>
          </form>
        )}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {buildings.map((b) => {
            const isEditing = editingBuildingId === b.id
            return (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border-glass)] p-3 text-xs"
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <GlassInput
                      value={editBldName}
                      onChange={(e) => setEditBldName(e.target.value)}
                      placeholder="Building name"
                    />
                    <GlassInput
                      value={editBldTower}
                      onChange={(e) => setEditBldTower(e.target.value)}
                      placeholder="Tower name"
                    />
                    <GlassInput
                      value={editBldFloors}
                      onChange={(e) => setEditBldFloors(e.target.value)}
                      placeholder="Floors (e.g. 1, 2, 3)"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        onClick={() => handleSaveBuilding(b)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingBuildingId(null)}
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {b.name}
                      </p>
                      <p className="text-[var(--text-muted)]">
                        {b.towerName} • Floors: {b.floors.join(', ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Edit ${b.name}`}
                        onClick={() => handleStartEditBuilding(b)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete ${b.name}`}
                        disabled={buildings.length <= 1}
                        onClick={() => handleDeleteBuilding(b)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </GlassCard>

      {/* Single + Bulk Generator Forms */}
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-lg font-bold">Generate Location QR Code</h2>
          <form onSubmit={handleCreateSingle} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="qr-building-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Building
                </label>
                <select
                  id="qr-building-select"
                  value={selectedBuilding?.id ?? ''}
                  onChange={(e) => {
                    const nextId = e.target.value
                    setBuildingId(nextId)
                    const nextBld = buildings.find((b) => b.id === nextId)
                    if (nextBld && nextBld.floors.length > 0) {
                      setFloorNumber(String(nextBld.floors[0]))
                    }
                  }}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="qr-floor-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Floor
                </label>
                <select
                  id="qr-floor-select"
                  value={floorNumber}
                  onChange={(e) => setFloorNumber(e.target.value)}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  {selectedBuilding.floors.map((f) => (
                    <option key={f} value={String(f)} className="bg-slate-900 text-white">
                      Floor {f}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="qr-zone-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Zone Type
                </label>
                <select
                  id="qr-zone-select"
                  value={zoneType}
                  onChange={(e) => setZoneType(e.target.value as QrZoneType)}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  {Object.entries(ZONE_LABELS).map(([val, text]) => (
                    <option key={val} value={val} className="bg-slate-900 text-white">
                      {text}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="qr-mode-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Handover Mode
                </label>
                <select
                  id="qr-mode-select"
                  value={deliveryMode}
                  onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  <option value="desk" className="bg-slate-900 text-white">
                    Desk Delivery
                  </option>
                  <option value="reception" className="bg-slate-900 text-white">
                    Reception Delivery
                  </option>
                  <option value="pickup" className="bg-slate-900 text-white">
                    Self Pickup
                  </option>
                </select>
              </div>

              <GlassInput
                label="Office / Desk / Room No."
                placeholder="e.g. 1208-C"
                value={officeNumber}
                onChange={(e) => setOfficeNumber(e.target.value)}
              />

              <GlassInput
                label="Display Label"
                placeholder="e.g. Product War Room"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>

            <Button type="submit" variant="primary">
              <Plus className="h-4 w-4" />
              Generate QR Code
            </Button>
          </form>
        </GlassCard>

        <GlassCard className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-lg font-bold">Bulk Generate QR Batch</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Quickly create sequential desk or room QR codes for {selectedBuilding.name}, Floor{' '}
            {floorNumber}.
          </p>
          <form onSubmit={handleBulkCreate} className="space-y-3">
            <GlassInput
              label="Office / Desk Prefix (e.g. OFFICE or DESK)"
              placeholder="e.g. OFFICE or DESK"
              value={bulkPrefix}
              onChange={(e) => setBulkPrefix(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <GlassInput
                label="Start Number"
                type="number"
                min={1}
                value={bulkStart}
                onChange={(e) => setBulkStart(e.target.value)}
              />
              <GlassInput
                label="Count (Max 25)"
                type="number"
                min={1}
                max={25}
                value={bulkCount}
                onChange={(e) => setBulkCount(e.target.value)}
              />
            </div>
            <Button type="submit" variant="brand" className="w-full">
              <Layers className="h-4 w-4" />
              Bulk Generate QR Codes
            </Button>
          </form>
        </GlassCard>
      </div>

      {/* QR Code Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {qrCodes.map((qr) => {
          const scanUrl = getScanUrl(qr.code)
          const conv =
            qr.scanCount > 0
              ? `${Math.round((qr.orderCount / qr.scanCount) * 100)}%`
              : '0%'
          return (
            <GlassCard key={qr.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <PrintableQrCard
                  scanUrl={scanUrl}
                  code={qr.code}
                  buildingName={qr.buildingName}
                  floorNumber={qr.floorNumber}
                  officeNumber={qr.officeNumber}
                  zoneLabel={ZONE_LABELS[qr.zoneType]}
                  supportEmail={businessConfig.supportEmail}
                  supportPhone={businessConfig.whatsappBusinessNumber}
                />
                <div className="flex flex-wrap items-center justify-between gap-1.5 px-1 text-[11px] text-[var(--text-secondary)]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={qr.isActive ? 'success' : 'danger'}>
                      {qr.isActive ? 'Active' : 'Disabled'}
                    </Badge>
                    <Badge variant="brand">{ZONE_LABELS[qr.zoneType]}</Badge>
                  </div>
                  <span style={{ fontFamily: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif' }}>
                    Scans: <strong>{qr.scanCount}</strong> • Orders:{' '}
                    <strong>{qr.orderCount}</strong> ({conv})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-glass)] pt-3">
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="glass"
                    onClick={() =>
                      downloadPrintableQrPng({
                        scanUrl,
                        code: qr.code,
                        buildingName: qr.buildingName,
                        floorNumber: qr.floorNumber,
                        officeNumber: qr.officeNumber,
                        zoneLabel: ZONE_LABELS[qr.zoneType],
                        supportEmail: businessConfig.supportEmail,
                        supportPhone: businessConfig.whatsappBusinessNumber,
                        label: qr.label,
                      })
                    }
                  >
                    <Download className="h-3.5 w-3.5" />
                    Card PNG
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="glass"
                    onClick={() =>
                      printQrCard({
                        scanUrl,
                        code: qr.code,
                        buildingName: qr.buildingName,
                        floorNumber: qr.floorNumber,
                        officeNumber: qr.officeNumber,
                        zoneLabel: ZONE_LABELS[qr.zoneType],
                        supportEmail: businessConfig.supportEmail,
                        supportPhone: businessConfig.whatsappBusinessNumber,
                        label: qr.label,
                      })
                    }
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print
                  </Button>

                  <Button asChild size="sm" variant="glass">
                    <Link to={`/qr-order?code=${encodeURIComponent(qr.code)}`}>
                      <ExternalLink className="h-3.5 w-3.5" />
                      Test Scan
                    </Link>
                  </Button>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => toggleQrCodeActive(qr.id)}
                  >
                    {qr.isActive ? 'Disable' : 'Enable'}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Regenerate ${qr.code}`}
                    title="Regenerate QR Token"
                    onClick={() => regenerateQrCodeToken(qr.id)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete ${qr.code}`}
                    onClick={() => deleteQrCode(qr.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                  </Button>
                </div>
              </div>
            </GlassCard>
          )
        })}
      </div>
    </div>
  )
}
