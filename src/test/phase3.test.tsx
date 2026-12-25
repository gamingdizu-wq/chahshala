import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '@/lib/theme'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { OrderRecord } from '@/types/ordering'
import { App } from '@/App'

function renderApp(initialRoute = '/') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('Phase 3 — Authentication, Customer Profile, Saved Addresses & Reorder', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('defaults safely to unconfigured demo mode when Supabase env vars are absent', () => {
    expect(isSupabaseConfigured).toBe(false)
  })

  it('redirects unauthenticated users from /profile to /auth', () => {
    renderApp('/profile')
    expect(screen.getByText(/customer account & office sign-in/i)).toBeInTheDocument()
  })

  it('supports Phone OTP verification, profile editing, address management, and preferences', async () => {
    const user = userEvent.setup()
    renderApp('/auth')

    // Switch to Phone OTP tab
    await user.click(screen.getByRole('tab', { name: /phone otp/i }))
    await user.type(screen.getByLabelText(/10-digit mobile number/i), '9876501234')
    await user.click(screen.getByRole('button', { name: /send verification otp/i }))

    expect(screen.getByText(/enter 123456/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/6-digit otp code/i), '123456')
    await user.click(screen.getByRole('button', { name: /verify otp & sign in/i }))

    // Redirected to /profile
    expect(
      await screen.findByText(/personal & work details/i, {}, { timeout: 5000 }),
    ).toBeInTheDocument()

    // Edit profile
    const nameInput = screen.getByLabelText(/full name/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Rohan Verma')
    await user.click(screen.getByRole('button', { name: /save profile changes/i }))
    expect(screen.getByText(/profile saved locally/i)).toBeInTheDocument()

    // Add a new office address
    await user.click(screen.getByRole('tab', { name: /addresses/i }))
    await user.type(screen.getByLabelText(/address label/i), 'Finance Wing')
    await user.type(screen.getByLabelText(/office \/ desk/i), '408-A')
    await user.click(screen.getByRole('button', { name: /save office address/i }))
    expect(screen.getByText('Finance Wing')).toBeInTheDocument()

    // Toggle promotional consent preference
    await user.click(screen.getByRole('tab', { name: /notifications/i }))
    const promoCheckbox = screen.getByLabelText(/promotional offers & chef drops/i)
    expect(promoCheckbox).not.toBeChecked()
    await user.click(promoCheckbox)
    expect(promoCheckbox).toBeChecked()

    // Sign out
    await user.click(screen.getByRole('button', { name: /sign out/i }))
    expect(screen.getByText(/customer account & office sign-in/i)).toBeInTheDocument()
  })

  it('reorders items from past order history into the cart drawer', async () => {
    const user = userEvent.setup()
    const seedOrder: OrderRecord = {
      id: 'AB-2026-999001',
      createdAt: '2026-12-05T12:00:00Z',
      status: 'Delivered',
      items: [
        {
          productId: 'prod-101',
          productName: 'Smoked Peri-Peri Paneer Bowl',
          quantity: 2,
          unitPrice: 239,
          lineTotal: 478,
          customizationsSummary: '',
          specialInstructions: 'Extra napkins',
        },
      ],
      subtotal: 478,
      discountAmount: 0,
      couponCode: null,
      deliveryFee: 15,
      taxAmount: 23.9,
      totalAmount: 516.9,
      paymentMethod: 'upi',
      deliveryMode: 'desk',
      address: {
        buildingName: 'Cyber Park Tower A',
        towerName: 'Tower A',
        floorNumber: '12',
        officeNumber: '1204-B',
        companyName: 'AetherLabs',
        customerName: 'Rohan Sharma',
        phoneNumber: '9876501234',
        deliveryInstructions: '',
      },
      estimatedPrepMinutes: 14,
      estimatedDeliveryMinutes: 20,
    }
    localStorage.setItem('aetherbite-orders-v1', JSON.stringify([seedOrder]))

    renderApp('/auth')
    await user.click(screen.getByRole('button', { name: /continue as demo customer/i }))

    await user.click(screen.getByRole('tab', { name: /order history/i }))
    expect(screen.getByText('AB-2026-999001')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /reorder/i }))
    const cartDialog = screen.getByRole('dialog', { name: /shopping cart/i })
    expect(within(cartDialog).getByText(/smoked peri-peri paneer bowl/i)).toBeInTheDocument()
  })
})
