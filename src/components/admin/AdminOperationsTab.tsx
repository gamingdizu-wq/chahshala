import { useMemo, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Download,
  FileSpreadsheet,
  Package,
  Plus,
  Printer,
  ReceiptIndianRupee,
  RefreshCcw,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react'
import { useOperations } from '@/context/operations-context'
import { useOrdering } from '@/context/ordering-context'
import { computeProfitAndLoss } from '@/lib/finance'
import { formatCurrency } from '@/lib/utils'
import type { CorporateInvoice, ExpenseCategory } from '@/types/operations'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { GlassModal } from '@/components/ui/modal'

type OperationsSubTab = 'pnl' | 'inventory' | 'suppliers' | 'expenses' | 'invoices'

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Staff Expenses',
  'Food Purchasing',
  'Packaging Expenses',
  'Delivery Expenses',
  'Rent',
  'Utilities',
  'Marketing Expenses',
  'Other Operating Costs',
]

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function AdminOperationsTab() {
  const { orders, buildings, businessConfig } = useOrdering()
  const {
    suppliers,
    inventoryItems,
    inventoryTransactions,
    purchaseEntries,
    wastageRecords,
    expenses,
    refunds,
    invoices,
    adjustStock,
    addSupplier,
    recordPurchaseEntry,
    recordWastage,
    addExpense,
    issueRefund,
    generateCorporateInvoice,
  } = useOperations()

  const [subTab, setSubTab] = useState<OperationsSubTab>('pnl')
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  )

  // Refund form state
  const [refundOrderId, setRefundOrderId] = useState(() => orders[0]?.id ?? 'AB-1001')
  const [refundAmount, setRefundAmount] = useState('120')
  const [refundMethod, setRefundMethod] = useState('upi')
  const [refundReason, setRefundReason] = useState('')

  // Inventory adjustment & wastage state
  const [adjItemId, setAdjItemId] = useState(() => inventoryItems[0]?.id ?? '')
  const [adjDelta, setAdjDelta] = useState('5')
  const [adjNote, setAdjNote] = useState('')
  const [wasteItemId, setWasteItemId] = useState(() => inventoryItems[0]?.id ?? '')
  const [wasteQty, setWasteQty] = useState('1')
  const [wasteReason, setWasteReason] = useState('')

  // Supplier & Purchase state
  const [supName, setSupName] = useState('')
  const [supContact, setSupContact] = useState('')
  const [supPhone, setSupPhone] = useState('')
  const [supCategory, setSupCategory] = useState('Produce & Dairy')
  const [supGstin, setSupGstin] = useState('')

  const [poSupplierId, setPoSupplierId] = useState(() => suppliers[0]?.id ?? '')
  const [poItemId, setPoItemId] = useState(() => inventoryItems[0]?.id ?? '')
  const [poQty, setPoQty] = useState('10')
  const [poUnitCost, setPoUnitCost] = useState('340')
  const [poInvoiceRef, setPoInvoiceRef] = useState('')

  // Expense state
  const [expCategoryFilter, setExpCategoryFilter] = useState<ExpenseCategory | 'All'>(
    'All',
  )
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Staff Expenses')
  const [expDescription, setExpDescription] = useState('')
  const [expAmount, setExpAmount] = useState('')
  const [expBuilding, setExpBuilding] = useState(
    () => buildings[0]?.name ?? 'Aether Tower — Central Kitchen',
  )
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10))

  // Corporate GST Invoice state
  const [invOrderId, setInvOrderId] = useState('')
  const [invCompany, setInvCompany] = useState('')
  const [invGstin, setInvGstin] = useState('')
  const [invAddress, setInvAddress] = useState('')
  const [invTaxable, setInvTaxable] = useState('1500')
  const [previewInvoice, setPreviewInvoice] = useState<CorporateInvoice | null>(null)

  const pnl = useMemo(
    () =>
      computeProfitAndLoss({
        orders,
        refunds,
        expenses,
        purchases: purchaseEntries,
        wastage: wastageRecords,
      }),
    [orders, refunds, expenses, purchaseEntries, wastageRecords],
  )

  const lowStockItems = useMemo(
    () => inventoryItems.filter((item) => item.currentStock <= item.reorderLevel),
    [inventoryItems],
  )

  const filteredExpenses = useMemo(
    () =>
      expCategoryFilter === 'All'
        ? expenses
        : expenses.filter((e) => e.category === expCategoryFilter),
    [expenses, expCategoryFilter],
  )

  const filteredExpensesTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses],
  )

  const handleIssueRefund = (e: FormEvent) => {
    e.preventDefault()
    const res = issueRefund({
      orderId: refundOrderId,
      amount: Number(refundAmount),
      reason: refundReason,
      paymentMethod: refundMethod,
    })
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error ?? 'Failed to issue refund.' })
      return
    }
    setRefundReason('')
    setFeedback({
      type: 'ok',
      text: `Refund ${res.refund?.id} recorded for order ${res.refund?.orderId}.`,
    })
  }

  const handleAdjustStock = (e: FormEvent) => {
    e.preventDefault()
    const res = adjustStock({
      inventoryId: adjItemId || inventoryItems[0]?.id || '',
      delta: Number(adjDelta),
      note: adjNote,
    })
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error ?? 'Stock adjustment failed.' })
      return
    }
    setAdjNote('')
    setFeedback({ type: 'ok', text: 'Inventory stock adjusted and logged.' })
  }

  const handleRecordWastage = (e: FormEvent) => {
    e.preventDefault()
    const res = recordWastage({
      inventoryId: wasteItemId || inventoryItems[0]?.id || '',
      quantity: Number(wasteQty),
      reason: wasteReason,
    })
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error ?? 'Wastage entry failed.' })
      return
    }
    setWasteReason('')
    setFeedback({
      type: 'ok',
      text: `Wastage logged (${res.record?.quantity} units, loss ${formatCurrency(res.record?.estimatedLoss ?? 0)}).`,
    })
  }

  const handleAddSupplier = (e: FormEvent) => {
    e.preventDefault()
    if (!supName.trim()) {
      setFeedback({ type: 'err', text: 'Supplier name is required.' })
      return
    }
    const created = addSupplier({
      name: supName,
      contactPerson: supContact || 'Accounts Desk',
      phone: supPhone || '+91 98000 00000',
      category: supCategory,
      gstin: supGstin,
    })
    setSupName('')
    setSupContact('')
    setSupPhone('')
    setSupGstin('')
    setPoSupplierId(created.id)
    setFeedback({ type: 'ok', text: `Supplier "${created.name}" added.` })
  }

  const handleRecordPurchase = (e: FormEvent) => {
    e.preventDefault()
    const res = recordPurchaseEntry({
      supplierId: poSupplierId || suppliers[0]?.id || '',
      inventoryId: poItemId || inventoryItems[0]?.id || '',
      quantity: Number(poQty),
      unitCost: Number(poUnitCost),
      invoiceRef: poInvoiceRef,
    })
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error ?? 'Purchase entry failed.' })
      return
    }
    setPoInvoiceRef('')
    setFeedback({
      type: 'ok',
      text: `Purchase ${res.entry?.invoiceRef} logged and inventory restocked.`,
    })
  }

  const handleAddExpense = (e: FormEvent) => {
    e.preventDefault()
    const res = addExpense({
      category: expCategory,
      description: expDescription,
      amount: Number(expAmount),
      buildingName: expBuilding,
      expenseDate: expDate,
    })
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error ?? 'Expense entry failed.' })
      return
    }
    setExpDescription('')
    setExpAmount('')
    setFeedback({
      type: 'ok',
      text: `Expense "${res.expense?.description}" recorded under ${res.expense?.category}.`,
    })
  }

  const handleSelectOrderForInvoice = (orderId: string) => {
    setInvOrderId(orderId)
    const matched = orders.find((o) => o.id === orderId)
    if (matched) {
      setInvTaxable(String(matched.subtotal))
      if (!invCompany) {
        setInvCompany(matched.address.companyName || matched.address.customerName)
      }
      if (!invAddress) {
        setInvAddress(`${matched.address.buildingName}, Floor ${matched.address.floorNumber}`)
      }
    }
  }

  const handleGenerateInvoice = (e: FormEvent) => {
    e.preventDefault()
    const res = generateCorporateInvoice({
      orderId: invOrderId || undefined,
      companyName: invCompany,
      gstin: invGstin,
      billingAddress: invAddress,
      taxableAmount: Number(invTaxable),
      gstRatePercent: businessConfig.taxRatePercent || 5,
    })
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error ?? 'Invoice generation failed.' })
      return
    }
    setInvCompany('')
    setInvGstin('')
    setInvAddress('')
    setFeedback({
      type: 'ok',
      text: `Corporate GST invoice ${res.invoice?.invoiceNumber} issued.`,
    })
    if (res.invoice) {
      setPreviewInvoice(res.invoice)
    }
  }

  const handleExportPnlCsv = () => {
    downloadCsv('aetherbite-pnl-summary.csv', [
      ['Metric', 'Amount (INR)'],
      ['Gross Sales', String(pnl.grossSales)],
      ['Discounts', String(pnl.discountsTotal)],
      ['Delivery Fees', String(pnl.deliveryFeesTotal)],
      ['GST Collected', String(pnl.gstCollected)],
      ['Refunds', String(pnl.refundsTotal)],
      ['Net Sales', String(pnl.netSales)],
      ['COGS & Wastage', String(pnl.cogsTotal)],
      ['Gross Profit', String(pnl.grossProfit)],
      ['Operating Expenses', String(pnl.operatingExpenses)],
      ['Net Profit', String(pnl.netProfit)],
      ['Cash Collections', String(pnl.cashCollections)],
      ['UPI Collections', String(pnl.upiCollections)],
      ['Online (Razorpay) Collections', String(pnl.onlineCollections)],
    ])
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-950 dark:text-white">
            Business Operations &amp; Finance
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Live P&amp;L reconciliation, stock ledger, supplier purchases, operating expenses &amp; GST invoices.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'pnl', label: 'Profit & Loss', icon: FileSpreadsheet },
              { id: 'inventory', label: 'Inventory & Wastage', icon: Package },
              { id: 'suppliers', label: 'Suppliers & Purchases', icon: Truck },
              { id: 'expenses', label: 'Expenses', icon: Wallet },
              { id: 'invoices', label: 'GST Invoices', icon: ReceiptIndianRupee },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const active = subTab === tab.id
            return (
              <Button
                key={tab.id}
                size="sm"
                variant={active ? 'primary' : 'glass'}
                onClick={() => {
                  setSubTab(tab.id)
                  setFeedback(null)
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
                {tab.id === 'inventory' && lowStockItems.length > 0 && (
                  <Badge variant="warning" className="ml-1 px-1.5 py-0 text-[10px]">
                    {lowStockItems.length}
                  </Badge>
                )}
              </Button>
            )
          })}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-700 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {subTab === 'pnl' && (
        <div className="space-y-6">
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="sm" variant="glass" onClick={handleExportPnlCsv}>
              <Download className="h-3.5 w-3.5" />
              Export P&amp;L CSV
            </Button>
            <Button size="sm" variant="glass" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <GlassCard className="p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Gross Sales ({orders.length} orders)
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">
                {formatCurrency(pnl.grossSales)}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                GST Collected: {formatCurrency(pnl.gstCollected)}
              </p>
            </GlassCard>

            <GlassCard className="p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Net Sales (After Refunds)
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">
                {formatCurrency(pnl.netSales)}
              </p>
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-300">
                Refunds: {formatCurrency(pnl.refundsTotal)}
              </p>
            </GlassCard>

            <GlassCard className="p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                COGS &amp; Operating Expenses
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">
                {formatCurrency(pnl.cogsTotal + pnl.operatingExpenses)}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                COGS {formatCurrency(pnl.cogsTotal)} · OpEx {formatCurrency(pnl.operatingExpenses)}
              </p>
            </GlassCard>

            <GlassCard className="p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Net Operating Profit
              </p>
              <p
                className={`mt-1 text-2xl font-bold ${
                  pnl.netProfit >= 0
                    ? 'text-emerald-600 dark:text-emerald-300'
                    : 'text-rose-600 dark:text-rose-300'
                }`}
              >
                {formatCurrency(pnl.netProfit)}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Wastage Loss: {formatCurrency(pnl.wastageLoss)}
              </p>
            </GlassCard>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <GlassCard className="space-y-4 p-5">
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                Payment Mode Reconciliation
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-3 dark:bg-slate-900/40">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Cash (COD)</p>
                  <p className="mt-1 text-lg font-bold text-slate-950 dark:text-white">
                    {formatCurrency(pnl.cashCollections)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-3 dark:bg-slate-900/40">
                  <p className="text-xs text-slate-500 dark:text-slate-400">UPI Desk</p>
                  <p className="mt-1 text-lg font-bold text-slate-950 dark:text-white">
                    {formatCurrency(pnl.upiCollections)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-3 dark:bg-slate-900/40">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Online (Razorpay)</p>
                  <p className="mt-1 text-lg font-bold text-slate-950 dark:text-white">
                    {formatCurrency(pnl.onlineCollections)}
                  </p>
                </div>
              </div>
              <div className="space-y-2 border-t border-white/15 pt-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Gross Profit</span>
                  <span className="font-semibold text-slate-950 dark:text-white">
                    {formatCurrency(pnl.grossProfit)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Discounts Granted</span>
                  <span className="font-semibold text-slate-950 dark:text-white">
                    {formatCurrency(pnl.discountsTotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Delivery Fee Revenue</span>
                  <span className="font-semibold text-slate-950 dark:text-white">
                    {formatCurrency(pnl.deliveryFeesTotal)}
                  </span>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                  Issue Refund Ledger
                </h3>
                <Badge variant="info">{refunds.length} logged</Badge>
              </div>
              <form onSubmit={handleIssueRefund} className="grid gap-3 sm:grid-cols-2">
                <GlassInput
                  aria-label="Refund Order ID"
                  placeholder="Order ID (e.g. AB-1001)"
                  value={refundOrderId}
                  onChange={(e) => setRefundOrderId(e.target.value)}
                />
                <GlassInput
                  aria-label="Refund Amount"
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="Refund Amount"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                />
                <select
                  aria-label="Refund Payment Method"
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value)}
                  className="glass-input h-10 rounded-xl px-3 text-sm text-slate-900 dark:text-white"
                >
                  <option value="upi">UPI</option>
                  <option value="razorpay">Razorpay Online</option>
                  <option value="cod">Cash</option>
                  <option value="wallet">Corporate Wallet</option>
                </select>
                <GlassInput
                  aria-label="Refund Reason"
                  placeholder="Reason (e.g. Missing item)"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                />
                <Button type="submit" size="sm" className="sm:col-span-2">
                  <RefreshCcw className="h-3.5 w-3.5" />
                  Record Separate Refund
                </Button>
              </form>

              {refunds.length > 0 && (
                <div className="max-h-36 space-y-2 overflow-y-auto pt-2 text-xs">
                  {refunds.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-xl border border-white/15 bg-white/10 px-3 py-2 dark:bg-slate-900/40"
                    >
                      <div>
                        <span className="font-semibold text-slate-950 dark:text-white">
                          {r.orderId}
                        </span>{' '}
                        · {r.reason}
                      </div>
                      <Badge variant="danger">-{formatCurrency(r.amount)}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      )}

      {subTab === 'inventory' && (
        <div className="space-y-6">
          {lowStockItems.length > 0 && (
            <GlassCard className="flex items-center gap-3 border-amber-400/40 bg-amber-500/10 p-4">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
              <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
                Low stock alert: {lowStockItems.map((i) => i.name).join(', ')} at or below reorder threshold.
              </p>
            </GlassCard>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <GlassCard className="space-y-3 p-5">
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                Stock Adjustment
              </h3>
              <form onSubmit={handleAdjustStock} className="grid gap-3 sm:grid-cols-3">
                <select
                  aria-label="Adjustment Inventory Item"
                  value={adjItemId}
                  onChange={(e) => setAdjItemId(e.target.value)}
                  className="glass-input h-10 rounded-xl px-3 text-sm text-slate-900 sm:col-span-2 dark:text-white"
                >
                  {inventoryItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.currentStock} {item.unit})
                    </option>
                  ))}
                </select>
                <GlassInput
                  aria-label="Stock Adjustment Delta"
                  type="number"
                  step="any"
                  placeholder="Delta (+/-)"
                  value={adjDelta}
                  onChange={(e) => setAdjDelta(e.target.value)}
                />
                <GlassInput
                  aria-label="Adjustment Note"
                  placeholder="Audit note / physical count reason"
                  value={adjNote}
                  onChange={(e) => setAdjNote(e.target.value)}
                  className="sm:col-span-2"
                />
                <Button type="submit" size="sm">
                  Apply Adjustment
                </Button>
              </form>
            </GlassCard>

            <GlassCard className="space-y-3 p-5">
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                Record Kitchen Wastage
              </h3>
              <form onSubmit={handleRecordWastage} className="grid gap-3 sm:grid-cols-3">
                <select
                  aria-label="Wastage Inventory Item"
                  value={wasteItemId}
                  onChange={(e) => setWasteItemId(e.target.value)}
                  className="glass-input h-10 rounded-xl px-3 text-sm text-slate-900 sm:col-span-2 dark:text-white"
                >
                  {inventoryItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.currentStock} {item.unit})
                    </option>
                  ))}
                </select>
                <GlassInput
                  aria-label="Wastage Quantity"
                  type="number"
                  min="0.1"
                  step="any"
                  placeholder="Qty wasted"
                  value={wasteQty}
                  onChange={(e) => setWasteQty(e.target.value)}
                />
                <GlassInput
                  aria-label="Wastage Reason"
                  placeholder="Spoilage / spill / expired batch"
                  value={wasteReason}
                  onChange={(e) => setWasteReason(e.target.value)}
                  className="sm:col-span-2"
                />
                <Button type="submit" size="sm" variant="glass">
                  <Trash2 className="h-3.5 w-3.5" />
                  Log Wastage
                </Button>
              </form>
            </GlassCard>
          </div>

          <GlassCard className="overflow-x-auto p-5">
            <h3 className="mb-3 text-base font-semibold text-slate-950 dark:text-white">
              Live Inventory Levels
            </h3>
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/15 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">SKU</th>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Stock</th>
                  <th className="py-2 pr-3">Reorder Level</th>
                  <th className="py-2 pr-3">Unit Cost</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {inventoryItems.map((item) => {
                  const isLow = item.currentStock <= item.reorderLevel
                  return (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs">{item.sku}</td>
                      <td className="py-2.5 pr-3 font-medium text-slate-950 dark:text-white">
                        {item.name}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">
                        {item.currentStock} {item.unit}
                      </td>
                      <td className="py-2.5 pr-3">
                        {item.reorderLevel} {item.unit}
                      </td>
                      <td className="py-2.5 pr-3">{formatCurrency(item.unitCost)}</td>
                      <td className="py-2.5">
                        <Badge variant={isLow ? 'warning' : 'success'}>
                          {isLow ? 'Low Stock' : 'Healthy'}
                        </Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </GlassCard>

          <GlassCard className="p-5">
            <h3 className="mb-3 text-base font-semibold text-slate-950 dark:text-white">
              Recent Stock Audit Trail
            </h3>
            <div className="space-y-2 text-xs">
              {inventoryTransactions.slice(0, 10).map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 dark:bg-slate-900/40"
                >
                  <div className="flex items-center gap-2">
                    {tx.delta >= 0 ? (
                      <ArrowUpRight className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4 text-rose-500" />
                    )}
                    <span className="font-semibold text-slate-950 dark:text-white">
                      {tx.itemName}
                    </span>
                    <Badge variant="info">{tx.type}</Badge>
                    <span className="text-slate-600 dark:text-slate-300">{tx.note}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        tx.delta >= 0
                          ? 'font-bold text-emerald-600 dark:text-emerald-300'
                          : 'font-bold text-rose-600 dark:text-rose-300'
                      }
                    >
                      {tx.delta > 0 ? `+${tx.delta}` : tx.delta}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Bal: {tx.resultingStock} · {tx.actor}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {subTab === 'suppliers' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <GlassCard className="space-y-3 p-5">
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                Record Supplier Purchase (Restock)
              </h3>
              <form onSubmit={handleRecordPurchase} className="grid gap-3 sm:grid-cols-2">
                <select
                  aria-label="Purchase Supplier"
                  value={poSupplierId}
                  onChange={(e) => setPoSupplierId(e.target.value)}
                  className="glass-input h-10 rounded-xl px-3 text-sm text-slate-900 dark:text-white"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Purchase Inventory Item"
                  value={poItemId}
                  onChange={(e) => setPoItemId(e.target.value)}
                  className="glass-input h-10 rounded-xl px-3 text-sm text-slate-900 dark:text-white"
                >
                  {inventoryItems.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.unit})
                    </option>
                  ))}
                </select>
                <GlassInput
                  aria-label="Purchase Quantity"
                  type="number"
                  min="0.1"
                  step="any"
                  placeholder="Quantity"
                  value={poQty}
                  onChange={(e) => setPoQty(e.target.value)}
                />
                <GlassInput
                  aria-label="Purchase Unit Cost"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Unit Cost"
                  value={poUnitCost}
                  onChange={(e) => setPoUnitCost(e.target.value)}
                />
                <GlassInput
                  aria-label="Supplier Invoice Ref"
                  placeholder="Invoice Reference (e.g. PO-901)"
                  value={poInvoiceRef}
                  onChange={(e) => setPoInvoiceRef(e.target.value)}
                />
                <Button type="submit" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  Record Purchase &amp; Restock
                </Button>
              </form>
            </GlassCard>

            <GlassCard className="space-y-3 p-5">
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                Add New Supplier
              </h3>
              <form onSubmit={handleAddSupplier} className="grid gap-3 sm:grid-cols-2">
                <GlassInput
                  aria-label="Supplier Name"
                  placeholder="Supplier Company Name"
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                />
                <GlassInput
                  aria-label="Supplier Contact Person"
                  placeholder="Contact Person"
                  value={supContact}
                  onChange={(e) => setSupContact(e.target.value)}
                />
                <GlassInput
                  aria-label="Supplier Phone"
                  placeholder="Phone Number"
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                />
                <GlassInput
                  aria-label="Supplier Category"
                  placeholder="Category (Produce, Packaging...)"
                  value={supCategory}
                  onChange={(e) => setSupCategory(e.target.value)}
                />
                <GlassInput
                  aria-label="Supplier GSTIN"
                  placeholder="GSTIN (optional)"
                  value={supGstin}
                  onChange={(e) => setSupGstin(e.target.value)}
                />
                <Button type="submit" size="sm" variant="glass">
                  <Plus className="h-3.5 w-3.5" />
                  Add Supplier
                </Button>
              </form>
            </GlassCard>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {suppliers.map((sup) => (
              <GlassCard key={sup.id} className="space-y-1 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-950 dark:text-white">{sup.name}</p>
                  <Badge variant="info">{sup.category}</Badge>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {sup.contactPerson} · {sup.phone}
                </p>
                {sup.gstin && (
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    GSTIN: {sup.gstin}
                  </p>
                )}
              </GlassCard>
            ))}
          </div>

          <GlassCard className="overflow-x-auto p-5">
            <h3 className="mb-3 text-base font-semibold text-slate-950 dark:text-white">
              Purchase Entries Ledger
            </h3>
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/15 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Invoice Ref</th>
                  <th className="py-2 pr-3">Supplier</th>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Qty</th>
                  <th className="py-2 pr-3">Unit Cost</th>
                  <th className="py-2">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {purchaseEntries.map((po) => (
                  <tr key={po.id}>
                    <td className="py-2.5 pr-3 font-mono text-xs">{po.invoiceRef}</td>
                    <td className="py-2.5 pr-3">{po.supplierName}</td>
                    <td className="py-2.5 pr-3 font-medium text-slate-950 dark:text-white">
                      {po.itemName}
                    </td>
                    <td className="py-2.5 pr-3">{po.quantity}</td>
                    <td className="py-2.5 pr-3">{formatCurrency(po.unitCost)}</td>
                    <td className="py-2.5 font-semibold">{formatCurrency(po.totalCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </div>
      )}

      {subTab === 'expenses' && (
        <div className="space-y-6">
          <GlassCard className="space-y-4 p-5">
            <h3 className="text-base font-semibold text-slate-950 dark:text-white">
              Log Operating Expense
            </h3>
            <form onSubmit={handleAddExpense} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <select
                aria-label="Expense Category"
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                className="glass-input h-10 rounded-xl px-3 text-sm text-slate-900 dark:text-white"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <GlassInput
                aria-label="Expense Description"
                placeholder="Description (e.g. Gas cylinder refill)"
                value={expDescription}
                onChange={(e) => setExpDescription(e.target.value)}
              />
              <GlassInput
                aria-label="Expense Amount"
                type="number"
                min="1"
                step="0.01"
                placeholder="Amount"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
              />
              <GlassInput
                aria-label="Expense Building"
                placeholder="Building / Branch"
                value={expBuilding}
                onChange={(e) => setExpBuilding(e.target.value)}
              />
              <div className="flex gap-2">
                <GlassInput
                  aria-label="Expense Date"
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                />
                <Button type="submit" size="sm" className="shrink-0">
                  Add
                </Button>
              </div>
            </form>
          </GlassCard>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['All', ...EXPENSE_CATEGORIES] as const).map((cat) => (
                <Button
                  key={cat}
                  size="sm"
                  variant={expCategoryFilter === cat ? 'primary' : 'glass'}
                  onClick={() => setExpCategoryFilter(cat)}
                >
                  {cat}
                </Button>
              ))}
            </div>
            <Badge variant="success">
              Filtered Total: {formatCurrency(filteredExpensesTotal)}
            </Badge>
          </div>

          <GlassCard className="overflow-x-auto p-5">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/15 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Description</th>
                  <th className="py-2 pr-3">Branch</th>
                  <th className="py-2">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id}>
                    <td className="py-2.5 pr-3 text-xs">{exp.expenseDate}</td>
                    <td className="py-2.5 pr-3">
                      <Badge variant="info">{exp.category}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-950 dark:text-white">
                      {exp.description}
                    </td>
                    <td className="py-2.5 pr-3 text-xs">{exp.buildingName}</td>
                    <td className="py-2.5 font-semibold">{formatCurrency(exp.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </div>
      )}

      {subTab === 'invoices' && (
        <div className="space-y-6">
          <GlassCard className="space-y-4 p-5">
            <h3 className="text-base font-semibold text-slate-950 dark:text-white">
              Generate Corporate GST Tax Invoice
            </h3>
            <form onSubmit={handleGenerateInvoice} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <select
                aria-label="Link Order (Optional)"
                value={invOrderId}
                onChange={(e) => handleSelectOrderForInvoice(e.target.value)}
                className="glass-input h-10 rounded-xl px-3 text-sm text-slate-900 dark:text-white"
              >
                <option value="">Custom Corporate Invoice (No Order)</option>
                {orders.map((ord) => (
                  <option key={ord.id} value={ord.id}>
                    {ord.id} · {ord.address.companyName || ord.address.customerName} ({formatCurrency(ord.subtotal)})
                  </option>
                ))}
              </select>
              <GlassInput
                aria-label="Company Name"
                placeholder="Company / Recipient Name"
                value={invCompany}
                onChange={(e) => setInvCompany(e.target.value)}
              />
              <GlassInput
                aria-label="Company GSTIN"
                placeholder="Client GSTIN (optional)"
                value={invGstin}
                onChange={(e) => setInvGstin(e.target.value)}
              />
              <GlassInput
                aria-label="Billing Address"
                placeholder="Billing Address"
                value={invAddress}
                onChange={(e) => setInvAddress(e.target.value)}
                className="sm:col-span-2"
              />
              <div className="flex gap-2">
                <GlassInput
                  aria-label="Taxable Amount"
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="Taxable Amount"
                  value={invTaxable}
                  onChange={(e) => setInvTaxable(e.target.value)}
                />
                <Button type="submit" size="sm" className="shrink-0">
                  Issue GST Invoice
                </Button>
              </div>
            </form>
          </GlassCard>

          <GlassCard className="overflow-x-auto p-5">
            <h3 className="mb-3 text-base font-semibold text-slate-950 dark:text-white">
              Issued Corporate Invoices ({invoices.length})
            </h3>
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/15 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Invoice #</th>
                  <th className="py-2 pr-3">Company</th>
                  <th className="py-2 pr-3">Taxable</th>
                  <th className="py-2 pr-3">CGST / SGST</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {invoices.map((inv) => (
                  <tr key={inv.invoiceNumber}>
                    <td className="py-2.5 pr-3 font-mono text-xs font-semibold">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-slate-950 dark:text-white">
                        {inv.companyName}
                      </p>
                      {inv.gstin && (
                        <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {inv.gstin}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">{formatCurrency(inv.taxableAmount)}</td>
                    <td className="py-2.5 pr-3 text-xs">
                      {formatCurrency(inv.cgstAmount)} + {formatCurrency(inv.sgstAmount)}
                    </td>
                    <td className="py-2.5 pr-3 font-bold">
                      {formatCurrency(inv.totalAmount)}
                    </td>
                    <td className="py-2.5">
                      <Button
                        size="sm"
                        variant="glass"
                        onClick={() => setPreviewInvoice(inv)}
                      >
                        View Tax Invoice
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </div>
      )}

      <GlassModal
        open={Boolean(previewInvoice)}
        onOpenChange={(open) => {
          if (!open) setPreviewInvoice(null)
        }}
        title={previewInvoice ? `Tax Invoice ${previewInvoice.invoiceNumber}` : 'Tax Invoice'}
        description="CGST + SGST Compliant Corporate Billing Summary"
      >
        {previewInvoice && (
          <div className="space-y-4 text-sm">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 dark:bg-slate-900/50">
              <p className="text-xs uppercase text-slate-500 dark:text-slate-400">
                Billed To
              </p>
              <p className="mt-1 font-semibold text-slate-950 dark:text-white">
                {previewInvoice.companyName}
              </p>
              {previewInvoice.gstin && (
                <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                  GSTIN: {previewInvoice.gstin}
                </p>
              )}
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {previewInvoice.billingAddress}
              </p>
              {previewInvoice.orderId && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Linked Order: {previewInvoice.orderId}
                </p>
              )}
            </div>

            <div className="space-y-2 border-t border-white/15 pt-3">
              <div className="flex justify-between">
                <span>Taxable Value</span>
                <span>{formatCurrency(previewInvoice.taxableAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>CGST</span>
                <span>{formatCurrency(previewInvoice.cgstAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>SGST</span>
                <span>{formatCurrency(previewInvoice.sgstAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-white/15 pt-2 text-base font-bold text-slate-950 dark:text-white">
                <span>Grand Total</span>
                <span>{formatCurrency(previewInvoice.totalAmount)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="glass" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                Print Invoice
              </Button>
              <Button size="sm" onClick={() => setPreviewInvoice(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  )
}
