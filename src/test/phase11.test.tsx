import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { computeProfitAndLoss, splitGstAmount, validateInventoryDelta } from '@/lib/finance'
import { ThemeProvider } from '@/lib/theme'
import { App } from '@/App'
import type { OrderRecord } from '@/types/ordering'
import type { InventoryItem } from '@/types/operations'

function renderApp(initialRoute = '/admin') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('Phase 11 — Business Operations, Inventory, Suppliers, Expenses & Finance', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('prevents negative inventory stock, splits GST cleanly, and computes P&L accurately', () => {
    const sampleItem: InventoryItem = {
      id: 'inv-1',
      sku: 'ING-01',
      name: 'Espresso Beans',
      unit: 'kg',
      currentStock: 5,
      reorderLevel: 3,
      unitCost: 900,
      supplierId: 'sup-1',
    }

    const bad = validateInventoryDelta(sampleItem, -6)
    expect(bad.ok).toBe(false)
    expect(bad.error).toMatch(/cannot reduce/i)
    expect(bad.nextStock).toBe(5)

    const good = validateInventoryDelta(sampleItem, -2)
    expect(good.ok).toBe(true)
    expect(good.nextStock).toBe(3)

    const gst = splitGstAmount(1000, 5)
    expect(gst.cgstAmount).toBe(25)
    expect(gst.sgstAmount).toBe(25)
    expect(gst.totalAmount).toBe(1050)

    const sampleOrders = [
      {
        id: 'ORD-1',
        totalAmount: 1050,
        discountAmount: 50,
        deliveryFee: 20,
        taxAmount: 50,
        paymentMethod: 'upi',
        status: 'Delivered',
      },
      {
        id: 'ORD-2',
        totalAmount: 525,
        discountAmount: 0,
        deliveryFee: 0,
        taxAmount: 25,
        paymentMethod: 'cod',
        status: 'Order Placed',
      },
      {
        id: 'ORD-CANC',
        totalAmount: 999,
        discountAmount: 0,
        deliveryFee: 0,
        taxAmount: 45,
        paymentMethod: 'razorpay',
        status: 'Cancelled',
      },
    ] as unknown as OrderRecord[]

    const summary = computeProfitAndLoss({
      orders: sampleOrders,
      refunds: [
        {
          id: 'ref-1',
          orderId: 'ORD-1',
          amount: 100,
          reason: 'Spill',
          paymentMethod: 'upi',
          status: 'Processed',
          createdAt: '2026-12-06T09:00:00.000Z',
        },
      ],
      expenses: [
        {
          id: 'exp-1',
          category: 'Staff Expenses',
          description: 'Shift pay',
          amount: 300,
          buildingName: 'Tower A',
          expenseDate: '2026-12-06',
          createdAt: '2026-12-06T09:00:00.000Z',
        },
      ],
      purchases: [
        {
          id: 'po-1',
          supplierId: 'sup-1',
          supplierName: 'Fresh',
          inventoryId: 'inv-1',
          itemName: 'Espresso Beans',
          quantity: 1,
          unitCost: 400,
          totalCost: 400,
          invoiceRef: 'INV-1',
          purchasedAt: '2026-12-06T08:00:00.000Z',
        },
      ],
      wastage: [
        {
          id: 'wst-1',
          inventoryId: 'inv-1',
          itemName: 'Espresso Beans',
          quantity: 1,
          estimatedLoss: 50,
          reason: 'Moisture',
          recordedAt: '2026-12-06T08:30:00.000Z',
        },
      ],
    })

    expect(summary.grossSales).toBe(1575)
    expect(summary.refundsTotal).toBe(100)
    expect(summary.netSales).toBe(1475)
    expect(summary.upiCollections).toBe(1050)
    expect(summary.cashCollections).toBe(525)
    expect(summary.onlineCollections).toBe(0)
    expect(summary.cogsTotal).toBe(450)
    expect(summary.operatingExpenses).toBe(300)
    expect(summary.netProfit).toBe(725)
  })

  it('operates P&L refunds, inventory negative-stock guard, purchases, expenses, and GST invoices in Admin', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /inventory & finance/i }))
    expect(screen.getByText(/business operations & finance/i)).toBeInTheDocument()

    // 1. Record a separate refund without modifying order totals
    await user.type(screen.getByLabelText(/refund reason/i), 'Cold coffee spilled')
    await user.click(screen.getByRole('button', { name: /record separate refund/i }))
    expect(screen.getByText(/recorded for order/i)).toBeInTheDocument()

    // 2. Inventory & Wastage: reject negative stock, then allow valid wastage
    await user.click(screen.getByRole('button', { name: /inventory & wastage/i }))
    const deltaInput = screen.getByLabelText(/stock adjustment delta/i)
    await user.clear(deltaInput)
    await user.type(deltaInput, '-999')
    await user.click(screen.getByRole('button', { name: /apply adjustment/i }))
    expect(screen.getByText(/cannot reduce/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/wastage reason/i), 'Evening prep trim')
    await user.click(screen.getByRole('button', { name: /log wastage/i }))
    expect(screen.getByText(/wastage logged/i)).toBeInTheDocument()

    // 3. Suppliers & Purchases
    await user.click(screen.getByRole('button', { name: /suppliers & purchases/i }))
    await user.type(screen.getByLabelText(/supplier invoice ref/i), 'PO-2026-999')
    await user.click(screen.getByRole('button', { name: /record purchase & restock/i }))
    expect(screen.getByText(/PO-2026-999 logged and inventory restocked/i)).toBeInTheDocument()

    // 4. Expenses
    await user.click(screen.getByRole('button', { name: /^expenses$/i }))
    await user.type(screen.getByLabelText(/expense description/i), 'Compostable cup restock')
    await user.type(screen.getByLabelText(/expense amount/i), '1250')
    await user.click(screen.getByRole('button', { name: /^add$/i }))
    expect(screen.getByText(/expense "compostable cup restock" recorded/i)).toBeInTheDocument()

    // 5. GST Invoices
    await user.click(screen.getByRole('button', { name: /gst invoices/i }))
    await user.type(screen.getByLabelText(/company name/i), 'Apex FinTech India Pvt Ltd')
    await user.type(screen.getByLabelText(/company gstin/i), '27AABCA1234D1Z2')
    await user.click(screen.getByRole('button', { name: /issue gst invoice/i }))

    const modal = screen.getByRole('dialog')
    expect(within(modal).getByText(/INV-2026-0002/i)).toBeInTheDocument()
    expect(within(modal).getByText(/Apex FinTech India Pvt Ltd/i)).toBeInTheDocument()
    expect(within(modal).getByText(/^CGST$/i)).toBeInTheDocument()
    expect(within(modal).getByText(/^SGST$/i)).toBeInTheDocument()
  })
})
