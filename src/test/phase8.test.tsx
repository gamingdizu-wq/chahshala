import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import {
  canCreditLoyaltyOnce,
  computeLoyaltyTier,
  validateWalletSpend,
} from '@/lib/retention'
import { ThemeProvider } from '@/lib/theme'
import type { CorporateWallet } from '@/types/retention'
import { App } from '@/App'

function renderApp(initialRoute = '/rewards') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('Phase 8 — Loyalty, Referrals, Corporate Wallets & Retention', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('enforces loyalty tier progression, duplicate-credit guard, and corporate wallet limits', () => {
    expect(computeLoyaltyTier(320)).toBe('Silver')
    expect(computeLoyaltyTier(750)).toBe('Gold')
    expect(computeLoyaltyTier(1600)).toBe('Platinum')

    expect(
      canCreditLoyaltyOnce(
        [
          {
            id: '1',
            pointsDelta: 50,
            type: 'order_earn',
            idempotencyKey: 'order:AB-1',
            description: 'Order earn',
            createdAt: '2026-12-06T00:00:00Z',
          },
        ],
        'order:AB-1',
      ),
    ).toBe(false)

    const wallet: CorporateWallet = {
      id: 'cw-1',
      employeeName: 'Rohan',
      employeeEmail: 'rohan@corp.in',
      companyName: 'AetherLabs',
      balance: 1000,
      dailyLimit: 300,
      monthlyLimit: 2000,
      dailySpent: 100,
      monthlySpent: 500,
      isActive: true,
    }

    // Remaining daily limit is 200; requesting 280 covers 200 and leaves 80 self-pay
    const splitRes = validateWalletSpend(wallet, 280)
    expect(splitRes.ok).toBe(true)
    expect(splitRes.coveredAmount).toBe(200)
    expect(splitRes.employeeSelfPayAmount).toBe(80)

    // Frozen wallet blocks spending
    expect(validateWalletSpend({ ...wallet, isActive: false }, 100).ok).toBe(false)
  })

  it('prevents duplicate birthday claims in /rewards and supports wallet checkout', async () => {
    const user = userEvent.setup()
    renderApp('/rewards')

    const birthdayBtn = screen.getByRole('button', { name: /claim birthday bonus/i })
    await user.click(birthdayBtn)
    expect(screen.getByText(/claimed 150 birthday reward points/i)).toBeInTheDocument()

    // Second click in same year must be blocked
    await user.click(birthdayBtn)
    expect(screen.getByText(/points already credited/i)).toBeInTheDocument()

    // Add item from Menu and pay using Corporate Employee Wallet at Checkout
    await user.click(screen.getByRole('link', { name: /^menu$/i }))
    await user.type(screen.getByPlaceholderText(/search dishes/i), 'Paneer Makhani Burger')
    await user.click(screen.getAllByRole('button', { name: /^add$/i })[0])

    const cartDialog = screen.getByRole('dialog', { name: /shopping cart/i })
    await user.click(within(cartDialog).getByRole('button', { name: /checkout/i }))

    const walletCheckbox = screen.getByLabelText(/use corporate employee wallet/i)
    await user.click(walletCheckbox)
    expect(walletCheckbox).toBeChecked()

    await user.click(screen.getByRole('button', { name: /place office order/i }))
    expect(screen.getByText(/paid by corporate wallet|corporate wallet covered/i)).toBeInTheDocument()
  })

  it('allows Admin to top up corporate wallets and launch retention campaigns', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /wallets & retention/i }))
    expect(screen.getByText(/corporate employee wallet controls/i)).toBeInTheDocument()

    const addBtns = screen.getAllByRole('button', { name: /add ₹500/i })
    await user.click(addBtns[0])
    expect(screen.getByText(/credited ₹500 to rohan sharma/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/campaign name/i), 'Q4 Comeback Perk')
    await user.click(screen.getByRole('button', { name: /launch retention campaign/i }))
    expect(screen.getByText('Q4 Comeback Perk')).toBeInTheDocument()

    // Pause and reactivate
    await user.click(screen.getAllByRole('button', { name: /^pause$/i })[0])
    expect(screen.getByText(/marked paused/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^activate$/i }))
    expect(screen.getByText(/marked active/i)).toBeInTheDocument()

    // Edit campaign name
    await user.click(screen.getByRole('button', { name: /edit q4 comeback perk/i }))
    const modal = screen.getByRole('dialog')
    const editName = within(modal).getByLabelText(/campaign name/i)
    await user.clear(editName)
    await user.type(editName, 'Q4 VIP Perk')
    await user.click(within(modal).getByRole('button', { name: /save campaign/i }))
    expect(screen.getByText('Q4 VIP Perk')).toBeInTheDocument()

    // Delete campaign
    await user.click(screen.getByRole('button', { name: /delete q4 vip perk/i }))
    expect(screen.queryByText('Q4 VIP Perk')).not.toBeInTheDocument()
  })
})
