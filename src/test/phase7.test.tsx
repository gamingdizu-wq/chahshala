import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import {
  calculateCorporateBulkPricing,
  canGenerateSubscriptionMeal,
  isGroupOrderOpen,
  isScheduleBeforeCutoff,
} from '@/lib/advanced-ordering'
import { ThemeProvider } from '@/lib/theme'
import type { CustomerSubscription, GroupOrder } from '@/types/advanced-ordering'
import { App } from '@/App'

function renderApp(initialRoute = '/plans') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('Phase 7 — Scheduled Orders, Subscriptions, Group & Corporate Bulk Orders', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('enforces schedule cutoff, duplicate subscription guard, group deadline, and bulk tiers', () => {
    const pastCheck = isScheduleBeforeCutoff('2024-01-10', '12:45')
    expect(pastCheck.ok).toBe(false)

    const futureCheck = isScheduleBeforeCutoff('2099-12-20', '12:45')
    expect(futureCheck.ok).toBe(true)

    const sub: CustomerSubscription = {
      id: 'sub-1',
      planId: 'plan-weekly-lunch',
      planName: 'Weekly Lunch',
      cadence: 'Weekly',
      mealSlot: 'Lunch',
      buildingId: 'bld-cyber-a',
      buildingName: 'Cyber Park Tower A',
      floorNumber: '12',
      officeNumber: '1204',
      deliverySlot: '12:45 PM',
      price: 1149,
      totalMeals: 5,
      remainingMeals: 3,
      status: 'Active',
      skippedDates: ['2026-12-08'],
      generatedDates: ['2026-12-07'],
      createdAt: '2026-12-06T00:00:00Z',
    }
    expect(canGenerateSubscriptionMeal(sub, '2026-12-07').ok).toBe(false)
    expect(canGenerateSubscriptionMeal(sub, '2026-12-08').ok).toBe(false)
    expect(canGenerateSubscriptionMeal(sub, '2026-12-09').ok).toBe(true)

    const expiredGroup: GroupOrder = {
      id: 'GRP-1',
      inviteCode: 'GRP-1',
      hostName: 'Host',
      title: 'Team',
      buildingId: 'bld-cyber-a',
      buildingName: 'Tower A',
      floorNumber: '5',
      officeNumber: '501',
      paymentSplitMode: 'single_payer',
      deadlineAt: '2024-01-01T12:00:00Z',
      status: 'Open',
      participants: [],
      createdAt: '2024-01-01T10:00:00Z',
    }
    expect(isGroupOrderOpen(expiredGroup).ok).toBe(false)

    const bulk30 = calculateCorporateBulkPricing(30, 300)
    expect(bulk30.bulkDiscountPercent).toBe(15)
    expect(bulk30.netAmount).toBe(7650)
  })

  it('subscribes, schedules an order, joins & submits a group order in /plans', async () => {
    const user = userEvent.setup()
    renderApp('/plans')

    // Subscribe to Daily Barista & Chai Pass
    const subscribeBtns = screen.getAllByRole('button', { name: /^subscribe$/i })
    await user.click(subscribeBtns[0])
    expect(screen.getByText(/subscribed to daily barista & chai pass/i)).toBeInTheDocument()

    // Switch to Scheduled Orders and schedule one
    await user.click(screen.getByRole('tab', { name: /scheduled orders/i }))
    await user.click(screen.getByRole('button', { name: /schedule order/i }))
    expect(screen.getByText(/scheduled order sch-/i)).toBeInTheDocument()

    // Switch to Group Orders, add colleague selection & submit group order
    await user.click(screen.getByRole('tab', { name: /group orders/i }))
    await user.type(screen.getByLabelText(/your name \(to add item\)/i), 'Karthik')
    await user.click(screen.getByRole('button', { name: /add my selection/i }))
    expect(screen.getByText(/added selection to group order/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /submit group order/i }))
    expect(screen.getByText(/group order submitted! order id: ab-grp-/i)).toBeInTheDocument()
  })

  it('prevents duplicate subscription meal dispatch and approves corporate catering in Admin', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /plans & bulk/i }))

    // Dispatch subscription meal once -> succeeds
    const dispatchBtn = screen.getByRole('button', { name: /dispatch meal/i })
    await user.click(dispatchBtn)
    expect(screen.getByText(/generated meal order ab-sub-/i)).toBeInTheDocument()

    // Dispatch again for same date -> blocked as duplicate
    await user.click(dispatchBtn)
    expect(screen.getByText(/already generated \(duplicate prevented\)/i)).toBeInTheDocument()

    // Approve corporate catering request
    await user.click(screen.getByRole('button', { name: /^approve$/i }))
    expect(screen.getByText('Approved')).toBeInTheDocument()
  })
})
