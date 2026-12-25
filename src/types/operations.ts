export type InventoryTransactionType =
  | 'purchase'
  | 'adjustment'
  | 'wastage'
  | 'sale'
  | 'restock'

export type ExpenseCategory =
  | 'Staff Expenses'
  | 'Food Purchasing'
  | 'Packaging Expenses'
  | 'Delivery Expenses'
  | 'Rent'
  | 'Utilities'
  | 'Marketing Expenses'
  | 'Other Operating Costs'

export interface Supplier {
  id: string
  name: string
  contactPerson: string
  phone: string
  category: string
  gstin?: string
}

export interface InventoryItem {
  id: string
  sku: string
  name: string
  unit: string
  currentStock: number
  reorderLevel: number
  unitCost: number
  supplierId: string
}

export interface InventoryTransaction {
  id: string
  inventoryId: string
  itemName: string
  delta: number
  resultingStock: number
  type: InventoryTransactionType
  note: string
  actor: string
  createdAt: string
}

export interface PurchaseEntry {
  id: string
  supplierId: string
  supplierName: string
  inventoryId: string
  itemName: string
  quantity: number
  unitCost: number
  totalCost: number
  invoiceRef: string
  purchasedAt: string
}

export interface WastageRecord {
  id: string
  inventoryId: string
  itemName: string
  quantity: number
  estimatedLoss: number
  reason: string
  recordedAt: string
}

export interface ExpenseRecord {
  id: string
  category: ExpenseCategory
  description: string
  amount: number
  buildingName: string
  expenseDate: string
  createdAt: string
}

export interface RefundRecord {
  id: string
  orderId: string
  amount: number
  reason: string
  paymentMethod: string
  status: 'Processed' | 'Pending'
  createdAt: string
}

export interface CorporateInvoice {
  invoiceNumber: string
  orderId?: string
  companyName: string
  gstin?: string
  billingAddress: string
  taxableAmount: number
  cgstAmount: number
  sgstAmount: number
  totalAmount: number
  issuedAt: string
}
