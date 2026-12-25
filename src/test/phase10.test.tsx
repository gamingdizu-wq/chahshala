import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import {
  computeWorkloadAdjustedEstimate,
  DEFAULT_DELIVERY_SLOTS,
  isSlotAvailableForOrder,
} from '@/lib/capacity'
import { ThemeProvider } from '@/lib/theme'
import { App } from '@/App'

function renderApp(initialRoute = '/kitchen') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('Phase 10 — Kitchen, Delivery, Live Tracking & Peak-Hour Capacity', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('enforces peak-hour slot capacity unless overridden and adjusts prep estimates by workload', () => {
    const fullSlot = DEFAULT_DELIVERY_SLOTS.find((s) => s.id === 'slot-lunch-peak')!
    expect(isSlotAvailableForOrder(fullSlot)).toBe(false)
    expect(isSlotAvailableForOrder({ ...fullSlot, isAdminOverrideOpen: true })).toBe(true)

    const lowLoad = computeWorkloadAdjustedEstimate({
      basePrepMinutes: 12,
      totalItemCount: 2,
      activeKitchenOrdersCount: 0,
      transitMinutes: 6,
    })
    const highLoad = computeWorkloadAdjustedEstimate({
      basePrepMinutes: 12,
      totalItemCount: 5,
      activeKitchenOrdersCount: 4,
      transitMinutes: 6,
    })
    expect(highLoad.estimatedPrepMinutes).toBeGreaterThan(lowLoad.estimatedPrepMinutes)
  })

  it('drives an order from Kitchen incoming -> Ready, claims in Delivery, and confirms Delivered', async () => {
    const user = userEvent.setup()
    renderApp('/kitchen')

    expect(screen.getByText(/kitchen queue & preparation timers/i)).toBeInTheDocument()

    // Accept Order Placed (AB-2026-410921), mark priority, report +10m delay
    await user.click(screen.getByRole('button', { name: /accept order/i }))
    expect(screen.getByText(/moved to "Order Accepted"/i)).toBeInTheDocument()

    const delayBtns = screen.getAllByRole('button', { name: /\+10m delay/i })
    await user.click(delayBtns[0])
    expect(screen.getByText(/reported \+10 min delay/i)).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: /start preparing/i })[0])
    await user.click(screen.getAllByRole('button', { name: /mark ready/i })[0])

    // Override Peak-Hour Slot in Kitchen Capacity tab and edit max capacity
    await user.click(screen.getByRole('tab', { name: /peak-hour slots/i }))
    const overrideBtns = screen.getAllByRole('button', { name: /override open/i })
    await user.click(overrideBtns[1])
    expect(screen.getByText(/admin override open/i)).toBeInTheDocument()

    const increaseBtns = screen.getAllByRole('button', { name: /increase capacity for/i })
    const expressInput = screen.getByLabelText(/max capacity for express/i) as HTMLInputElement
    const beforeCap = Number(expressInput.value)
    await user.click(increaseBtns[0])
    expect(Number(expressInput.value)).toBe(beforeCap + 1)

    // Switch to Delivery Dashboard: Vikram cannot see Suresh's assigned order (runner isolation)
    await user.click(screen.getByRole('link', { name: /^delivery$/i }))
    expect(screen.queryByText('AB-2026-410884')).not.toBeInTheDocument()

    // Switch active runner to Suresh Kumar and complete the assigned delivery
    await user.selectOptions(
      screen.getByLabelText(/active delivery staff/i),
      'Suresh Kumar (Tower B Runner)',
    )
    expect(screen.getByText('AB-2026-410884')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /mark picked up/i }))
    expect(screen.getByText(/accepted delivery for/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /out for delivery/i }))
    await user.click(screen.getByRole('button', { name: /confirm delivered/i }))
    expect(screen.getByText(/confirmed delivered/i)).toBeInTheDocument()
  })

  it('displays live order tracking timeline and blocks full slots at checkout', async () => {
    const user = userEvent.setup()
    renderApp('/track/AB-2026-410921')

    expect(screen.getByText(/live order tracking/i)).toBeInTheDocument()
    expect(screen.getByText(/estimated delivery \(not guaranteed\)/i)).toBeInTheDocument()
    expect(screen.getAllByText('Order Placed').length).toBeGreaterThanOrEqual(2)

    // Go to Menu -> add item -> Checkout and verify Peak Lunch slot is disabled
    await user.click(screen.getByRole('link', { name: /^menu$/i }))
    await user.type(screen.getByPlaceholderText(/search dishes/i), 'Paneer Makhani Burger')
    await user.click(screen.getAllByRole('button', { name: /^add$/i })[0])
    const cartDialog = screen.getByRole('dialog', { name: /shopping cart/i })
    await user.click(within(cartDialog).getByRole('button', { name: /checkout/i }))

    const fullSlotBtn = screen.getByRole('button', { name: /peak lunch/i })
    expect(fullSlotBtn).toBeDisabled()
  })
})
