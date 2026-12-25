import { createContext, useContext } from 'react'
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

export interface OperationsContextValue {
  suppliers: Supplier[]
  inventoryItems: InventoryItem[]
  inventoryTransactions: InventoryTransaction[]
  purchaseEntries: PurchaseEntry[]
  wastageRecords: WastageRecord[]
  expenses: ExpenseRecord[]
  refunds: RefundRecord[]
  invoices: CorporateInvoice[]
  adjustStock: (params: {
    inventoryId: string
    delta: number
    type?: Extract<InventoryTransactionType, 'adjustment' | 'restock' | 'sale'>
    note: string
  }) => { ok: boolean; error?: string }
  addSupplier: (params: {
    name: string
    contactPerson: string
    phone: string
    category: string
    gstin?: string
  }) => Supplier
  recordPurchaseEntry: (params: {
    supplierId: string
    inventoryId: string
    quantity: number
    unitCost: number
    invoiceRef: string
  }) => { ok: boolean; error?: string; entry?: PurchaseEntry }
  recordWastage: (params: {
    inventoryId: string
    quantity: number
    reason: string
  }) => { ok: boolean; error?: string; record?: WastageRecord }
  addExpense: (params: {
    category: ExpenseCategory
    description: string
    amount: number
    buildingName: string
    expenseDate: string
  }) => { ok: boolean; error?: string; expense?: ExpenseRecord }
  issueRefund: (params: {
    orderId: string
    amount: number
    reason: string
    paymentMethod: string
  }) => { ok: boolean; error?: string; refund?: RefundRecord }
  generateCorporateInvoice: (params: {
    orderId?: string
    companyName: string
    gstin?: string
    billingAddress: string
    taxableAmount: number
    gstRatePercent?: number
  }) => { ok: boolean; error?: string; invoice?: CorporateInvoice }
}

export const OperationsContext = createContext<OperationsContextValue | undefined>(
  undefined,
)

export function useOperations(): OperationsContextValue {
  const ctx = useContext(OperationsContext)
  if (!ctx) {
    throw new Error('useOperations must be used within an OperationsProvider')
  }
  return ctx
}
