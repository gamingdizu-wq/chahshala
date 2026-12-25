import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '@/context/auth-context'
import { OperationsContext, type OperationsContextValue } from '@/context/operations-context'
import { splitGstAmount, validateInventoryDelta } from '@/lib/finance'
import { roundCurrency } from '@/lib/pricing'
import type {
  CorporateInvoice,
  ExpenseCategory,
  ExpenseRecord,
  InventoryItem,
  InventoryTransaction,
  InventoryTransactionType,
  PurchaseEntry,
  RefundRecord,
  Supplier,
  WastageRecord,
} from '@/types/operations'

const STORAGE_KEY = 'aetherbite-operations-v1'

interface StoredOperationsState {
  suppliers: Supplier[]
  inventoryItems: InventoryItem[]
  inventoryTransactions: InventoryTransaction[]
  purchaseEntries: PurchaseEntry[]
  wastageRecords: WastageRecord[]
  expenses: ExpenseRecord[]
  refunds: RefundRecord[]
  invoices: CorporateInvoice[]
}

const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-fresh',
    name: 'Sahyadri Fresh Farms',
    contactPerson: 'Vikram Kulkarni',
    phone: '+91 98201 44110',
    category: 'Produce & Dairy',
    gstin: '27AABCS1429B1Z5',
  },
  {
    id: 'sup-roast',
    name: 'Blue Ridge Coffee Roasters',
    contactPerson: 'Meera Nair',
    phone: '+91 98450 22918',
    category: 'Beverages & Beans',
    gstin: '29AAFCB8812K1Z1',
  },
  {
    id: 'sup-pack',
    name: 'EcoPack Bio Containers',
    contactPerson: 'Arjun Deshmukh',
    phone: '+91 97654 11802',
    category: 'Compostable Packaging',
    gstin: '27AADCE9901M1Z8',
  },
]

const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'inv-paneer',
    sku: 'ING-PNR-01',
    name: 'Artisan Malai Paneer',
    unit: 'kg',
    currentStock: 28,
    reorderLevel: 10,
    unitCost: 340,
    supplierId: 'sup-fresh',
  },
  {
    id: 'inv-beans',
    sku: 'BEV-ESP-02',
    name: 'Single-Origin Espresso Beans',
    unit: 'kg',
    currentStock: 6,
    reorderLevel: 8,
    unitCost: 980,
    supplierId: 'sup-roast',
  },
  {
    id: 'inv-boxes',
    sku: 'PKG-BWL-03',
    name: 'Kraft Glass-Lid Meal Bowls',
    unit: 'pcs',
    currentStock: 420,
    reorderLevel: 150,
    unitCost: 11.5,
    supplierId: 'sup-pack',
  },
  {
    id: 'inv-avocado',
    sku: 'ING-AVO-04',
    name: 'Hass Avocado Crates',
    unit: 'kg',
    currentStock: 14,
    reorderLevel: 6,
    unitCost: 520,
    supplierId: 'sup-fresh',
  },
]

const INITIAL_TRANSACTIONS: InventoryTransaction[] = [
  {
    id: 'tx-1001',
    inventoryId: 'inv-paneer',
    itemName: 'Artisan Malai Paneer',
    delta: 30,
    resultingStock: 30,
    type: 'purchase',
    note: 'PO-2026-041 Morning dairy intake',
    actor: 'Kitchen Store Manager',
    createdAt: '2026-12-05T07:15:00.000Z',
  },
  {
    id: 'tx-1002',
    inventoryId: 'inv-paneer',
    itemName: 'Artisan Malai Paneer',
    delta: -2,
    resultingStock: 28,
    type: 'wastage',
    note: 'Cold-chain seal tear on 1 tray',
    actor: 'Chef Ritu',
    createdAt: '2026-12-05T14:30:00.000Z',
  },
]

const INITIAL_PURCHASES: PurchaseEntry[] = [
  {
    id: 'po-2026-041',
    supplierId: 'sup-fresh',
    supplierName: 'Sahyadri Fresh Farms',
    inventoryId: 'inv-paneer',
    itemName: 'Artisan Malai Paneer',
    quantity: 30,
    unitCost: 340,
    totalCost: 10200,
    invoiceRef: 'SFF/26-27/892',
    purchasedAt: '2026-12-05T07:15:00.000Z',
  },
  {
    id: 'po-2026-042',
    supplierId: 'sup-pack',
    supplierName: 'EcoPack Bio Containers',
    inventoryId: 'inv-boxes',
    itemName: 'Kraft Glass-Lid Meal Bowls',
    quantity: 500,
    unitCost: 11.5,
    totalCost: 5750,
    invoiceRef: 'EPC/26-27/314',
    purchasedAt: '2026-12-04T11:00:00.000Z',
  },
]

const INITIAL_WASTAGE: WastageRecord[] = [
  {
    id: 'wst-101',
    inventoryId: 'inv-paneer',
    itemName: 'Artisan Malai Paneer',
    quantity: 2,
    estimatedLoss: 680,
    reason: 'Cold-chain seal tear during prep',
    recordedAt: '2026-12-05T14:30:00.000Z',
  },
]

const INITIAL_EXPENSES: ExpenseRecord[] = [
  {
    id: 'exp-101',
    category: 'Staff Expenses',
    description: 'Kitchen shift & runner allowances (Week 1)',
    amount: 14500,
    buildingName: 'Aether Tower — Central Kitchen',
    expenseDate: '2026-12-05',
    createdAt: '2026-12-05T18:00:00.000Z',
  },
  {
    id: 'exp-102',
    category: 'Packaging Expenses',
    description: 'Tamper-evident thermal bags & cutlery sleeves',
    amount: 3200,
    buildingName: 'Aether Tower — Central Kitchen',
    expenseDate: '2026-12-04',
    createdAt: '2026-12-04T15:20:00.000Z',
  },
  {
    id: 'exp-103',
    category: 'Utilities',
    description: 'Induction line electricity & RO filtration',
    amount: 4850,
    buildingName: 'Aether Tower — Central Kitchen',
    expenseDate: '2026-12-03',
    createdAt: '2026-12-03T10:10:00.000Z',
  },
]

const INITIAL_INVOICES: CorporateInvoice[] = [
  {
    invoiceNumber: 'INV-2026-0001',
    orderId: 'AB-88412',
    companyName: 'Orion Cloud Labs Pvt Ltd',
    gstin: '27AABCO4421R1Z9',
    billingAddress: 'Floor 11, Wing A, Aether Tech Park, Bengaluru 560103',
    taxableAmount: 1840,
    cgstAmount: 46,
    sgstAmount: 46,
    totalAmount: 1932,
    issuedAt: '2026-12-05T13:45:00.000Z',
  },
]

function loadStoredState(): StoredOperationsState {
  if (typeof window === 'undefined') {
    return {
      suppliers: INITIAL_SUPPLIERS,
      inventoryItems: INITIAL_INVENTORY,
      inventoryTransactions: INITIAL_TRANSACTIONS,
      purchaseEntries: INITIAL_PURCHASES,
      wastageRecords: INITIAL_WASTAGE,
      expenses: INITIAL_EXPENSES,
      refunds: [],
      invoices: INITIAL_INVOICES,
    }
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return {
        suppliers: INITIAL_SUPPLIERS,
        inventoryItems: INITIAL_INVENTORY,
        inventoryTransactions: INITIAL_TRANSACTIONS,
        purchaseEntries: INITIAL_PURCHASES,
        wastageRecords: INITIAL_WASTAGE,
        expenses: INITIAL_EXPENSES,
        refunds: [],
        invoices: INITIAL_INVOICES,
      }
    }
    const parsed = JSON.parse(raw) as Partial<StoredOperationsState>
    return {
      suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : INITIAL_SUPPLIERS,
      inventoryItems: Array.isArray(parsed.inventoryItems)
        ? parsed.inventoryItems
        : INITIAL_INVENTORY,
      inventoryTransactions: Array.isArray(parsed.inventoryTransactions)
        ? parsed.inventoryTransactions
        : INITIAL_TRANSACTIONS,
      purchaseEntries: Array.isArray(parsed.purchaseEntries)
        ? parsed.purchaseEntries
        : INITIAL_PURCHASES,
      wastageRecords: Array.isArray(parsed.wastageRecords)
        ? parsed.wastageRecords
        : INITIAL_WASTAGE,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : INITIAL_EXPENSES,
      refunds: Array.isArray(parsed.refunds) ? parsed.refunds : [],
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : INITIAL_INVOICES,
    }
  } catch {
    return {
      suppliers: INITIAL_SUPPLIERS,
      inventoryItems: INITIAL_INVENTORY,
      inventoryTransactions: INITIAL_TRANSACTIONS,
      purchaseEntries: INITIAL_PURCHASES,
      wastageRecords: INITIAL_WASTAGE,
      expenses: INITIAL_EXPENSES,
      refunds: [],
      invoices: INITIAL_INVOICES,
    }
  }
}

export function OperationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [state, setState] = useState<StoredOperationsState>(loadStoredState)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [state])

  const actorLabel = user?.fullName || user?.email || 'Operations Admin'

  const adjustStock = useCallback(
    (params: {
      inventoryId: string
      delta: number
      type?: Extract<InventoryTransactionType, 'adjustment' | 'restock' | 'sale'>
      note: string
    }) => {
      const target = state.inventoryItems.find((i) => i.id === params.inventoryId)
      if (!target) {
        return { ok: false, error: 'Inventory item not found.' }
      }
      if (!Number.isFinite(params.delta) || params.delta === 0) {
        return { ok: false, error: 'Stock adjustment delta must be non-zero.' }
      }
      const validation = validateInventoryDelta(target, params.delta)
      if (!validation.ok) {
        return { ok: false, error: validation.error }
      }
      const now = new Date().toISOString()
      const txType: InventoryTransactionType =
        params.type ?? (params.delta > 0 ? 'restock' : 'adjustment')
      const tx: InventoryTransaction = {
        id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        inventoryId: target.id,
        itemName: target.name,
        delta: roundCurrency(params.delta),
        resultingStock: validation.nextStock,
        type: txType,
        note: params.note.trim() || 'Manual stock adjustment',
        actor: actorLabel,
        createdAt: now,
      }
      setState((prev) => ({
        ...prev,
        inventoryItems: prev.inventoryItems.map((i) =>
          i.id === target.id ? { ...i, currentStock: validation.nextStock } : i,
        ),
        inventoryTransactions: [tx, ...prev.inventoryTransactions],
      }))
      return { ok: true }
    },
    [actorLabel, state.inventoryItems],
  )

  const addSupplier = useCallback(
    (params: {
      name: string
      contactPerson: string
      phone: string
      category: string
      gstin?: string
    }) => {
      const created: Supplier = {
        id: `sup-${Date.now()}`,
        name: params.name.trim(),
        contactPerson: params.contactPerson.trim(),
        phone: params.phone.trim(),
        category: params.category.trim(),
        gstin: params.gstin?.trim() || undefined,
      }
      setState((prev) => ({
        ...prev,
        suppliers: [created, ...prev.suppliers],
      }))
      return created
    },
    [],
  )

  const recordPurchaseEntry = useCallback(
    (params: {
      supplierId: string
      inventoryId: string
      quantity: number
      unitCost: number
      invoiceRef: string
    }) => {
      if (!Number.isFinite(params.quantity) || params.quantity <= 0) {
        return { ok: false, error: 'Purchase quantity must be greater than 0.' }
      }
      if (!Number.isFinite(params.unitCost) || params.unitCost < 0) {
        return { ok: false, error: 'Unit cost cannot be negative.' }
      }
      const supplier = state.suppliers.find((s) => s.id === params.supplierId)
      const item = state.inventoryItems.find((i) => i.id === params.inventoryId)
      if (!supplier || !item) {
        return { ok: false, error: 'Select a valid supplier and inventory item.' }
      }
      const validation = validateInventoryDelta(item, params.quantity)
      if (!validation.ok) {
        return { ok: false, error: validation.error }
      }
      const now = new Date().toISOString()
      const totalCost = roundCurrency(params.quantity * params.unitCost)
      const entry: PurchaseEntry = {
        id: `po-${Date.now()}`,
        supplierId: supplier.id,
        supplierName: supplier.name,
        inventoryId: item.id,
        itemName: item.name,
        quantity: roundCurrency(params.quantity),
        unitCost: roundCurrency(params.unitCost),
        totalCost,
        invoiceRef: params.invoiceRef.trim() || `INV-${Date.now().toString().slice(-5)}`,
        purchasedAt: now,
      }
      const tx: InventoryTransaction = {
        id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        inventoryId: item.id,
        itemName: item.name,
        delta: roundCurrency(params.quantity),
        resultingStock: validation.nextStock,
        type: 'purchase',
        note: `Purchase ${entry.invoiceRef} from ${supplier.name}`,
        actor: actorLabel,
        createdAt: now,
      }
      setState((prev) => ({
        ...prev,
        inventoryItems: prev.inventoryItems.map((i) =>
          i.id === item.id
            ? {
                ...i,
                currentStock: validation.nextStock,
                unitCost: roundCurrency(params.unitCost),
              }
            : i,
        ),
        purchaseEntries: [entry, ...prev.purchaseEntries],
        inventoryTransactions: [tx, ...prev.inventoryTransactions],
      }))
      return { ok: true, entry }
    },
    [actorLabel, state.inventoryItems, state.suppliers],
  )

  const recordWastage = useCallback(
    (params: { inventoryId: string; quantity: number; reason: string }) => {
      if (!Number.isFinite(params.quantity) || params.quantity <= 0) {
        return { ok: false, error: 'Wastage quantity must be greater than 0.' }
      }
      const item = state.inventoryItems.find((i) => i.id === params.inventoryId)
      if (!item) {
        return { ok: false, error: 'Inventory item not found.' }
      }
      const validation = validateInventoryDelta(item, -params.quantity)
      if (!validation.ok) {
        return { ok: false, error: validation.error }
      }
      const now = new Date().toISOString()
      const estimatedLoss = roundCurrency(params.quantity * item.unitCost)
      const record: WastageRecord = {
        id: `wst-${Date.now()}`,
        inventoryId: item.id,
        itemName: item.name,
        quantity: roundCurrency(params.quantity),
        estimatedLoss,
        reason: params.reason.trim() || 'Prep spoilage / wastage',
        recordedAt: now,
      }
      const tx: InventoryTransaction = {
        id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        inventoryId: item.id,
        itemName: item.name,
        delta: -roundCurrency(params.quantity),
        resultingStock: validation.nextStock,
        type: 'wastage',
        note: record.reason,
        actor: actorLabel,
        createdAt: now,
      }
      setState((prev) => ({
        ...prev,
        inventoryItems: prev.inventoryItems.map((i) =>
          i.id === item.id ? { ...i, currentStock: validation.nextStock } : i,
        ),
        wastageRecords: [record, ...prev.wastageRecords],
        inventoryTransactions: [tx, ...prev.inventoryTransactions],
      }))
      return { ok: true, record }
    },
    [actorLabel, state.inventoryItems],
  )

  const addExpense = useCallback(
    (params: {
      category: ExpenseCategory
      description: string
      amount: number
      buildingName: string
      expenseDate: string
    }) => {
      if (!Number.isFinite(params.amount) || params.amount <= 0) {
        return { ok: false, error: 'Expense amount must be greater than 0.' }
      }
      if (!params.description.trim()) {
        return { ok: false, error: 'Expense description is required.' }
      }
      const expense: ExpenseRecord = {
        id: `exp-${Date.now()}`,
        category: params.category,
        description: params.description.trim(),
        amount: roundCurrency(params.amount),
        buildingName: params.buildingName.trim() || 'Aether Tower — Central Kitchen',
        expenseDate: params.expenseDate || new Date().toISOString().slice(0, 10),
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({
        ...prev,
        expenses: [expense, ...prev.expenses],
      }))
      return { ok: true, expense }
    },
    [],
  )

  const issueRefund = useCallback(
    (params: {
      orderId: string
      amount: number
      reason: string
      paymentMethod: string
    }) => {
      if (!params.orderId.trim()) {
        return { ok: false, error: 'Order ID is required to issue a refund.' }
      }
      if (!Number.isFinite(params.amount) || params.amount <= 0) {
        return { ok: false, error: 'Refund amount must be greater than 0.' }
      }
      const refund: RefundRecord = {
        id: `ref-${Date.now()}`,
        orderId: params.orderId.trim(),
        amount: roundCurrency(params.amount),
        reason: params.reason.trim() || 'Customer service adjustment',
        paymentMethod: params.paymentMethod.trim() || 'upi',
        status: 'Processed',
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({
        ...prev,
        refunds: [refund, ...prev.refunds],
      }))
      return { ok: true, refund }
    },
    [],
  )

  const generateCorporateInvoice = useCallback(
    (params: {
      orderId?: string
      companyName: string
      gstin?: string
      billingAddress: string
      taxableAmount: number
      gstRatePercent?: number
    }) => {
      if (!params.companyName.trim()) {
        return { ok: false, error: 'Company / recipient name is required.' }
      }
      if (!Number.isFinite(params.taxableAmount) || params.taxableAmount <= 0) {
        return { ok: false, error: 'Taxable amount must be greater than 0.' }
      }
      const gst = splitGstAmount(
        roundCurrency(params.taxableAmount),
        params.gstRatePercent ?? 5,
      )
      let createdInvoice: CorporateInvoice | undefined
      setState((prev) => {
        const nextSeq = String(prev.invoices.length + 1).padStart(4, '0')
        const invoiceNumber = `INV-2026-${nextSeq}`
        createdInvoice = {
          invoiceNumber,
          orderId: params.orderId?.trim() || undefined,
          companyName: params.companyName.trim(),
          gstin: params.gstin?.trim() || undefined,
          billingAddress:
            params.billingAddress.trim() || 'Corporate Campus Delivery Desk',
          taxableAmount: roundCurrency(params.taxableAmount),
          cgstAmount: gst.cgstAmount,
          sgstAmount: gst.sgstAmount,
          totalAmount: gst.totalAmount,
          issuedAt: new Date().toISOString(),
        }
        return {
          ...prev,
          invoices: [createdInvoice, ...prev.invoices],
        }
      })
      return { ok: true, invoice: createdInvoice }
    },
    [],
  )

  const value = useMemo<OperationsContextValue>(
    () => ({
      suppliers: state.suppliers,
      inventoryItems: state.inventoryItems,
      inventoryTransactions: state.inventoryTransactions,
      purchaseEntries: state.purchaseEntries,
      wastageRecords: state.wastageRecords,
      expenses: state.expenses,
      refunds: state.refunds,
      invoices: state.invoices,
      adjustStock,
      addSupplier,
      recordPurchaseEntry,
      recordWastage,
      addExpense,
      issueRefund,
      generateCorporateInvoice,
    }),
    [
      state,
      adjustStock,
      addSupplier,
      recordPurchaseEntry,
      recordWastage,
      addExpense,
      issueRefund,
      generateCorporateInvoice,
    ],
  )

  return (
    <OperationsContext.Provider value={value}>
      {children}
    </OperationsContext.Provider>
  )
}
