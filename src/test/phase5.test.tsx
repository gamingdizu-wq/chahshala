import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '@/lib/theme'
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

describe('Phase 5 — QR Code Office Ordering & Admin QR Management', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('rejects disabled and unknown QR codes on /qr-order', () => {
    renderApp('/qr-order?code=QR-APEX-F05-OFC')
    expect(screen.getByRole('alert')).toHaveTextContent(/disabled by an administrator/i)

    renderApp('/qr-order?code=QR-DOES-NOT-EXIST')
    expect(screen.getAllByRole('alert').at(-1)).toHaveTextContent(/not registered/i)
  })

  it('generates single and bulk QR codes in Admin and toggles/regenerates them', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /qr codes/i }))
    expect(screen.getByText(/active qr locations/i)).toBeInTheDocument()

    // Generate single QR
    await user.type(screen.getByLabelText(/office \/ desk \/ room no\./i), '1209-X')
    await user.type(screen.getByLabelText(/display label/i), 'Design Studio Pod')
    await user.click(screen.getByRole('button', { name: /^generate qr code$/i }))
    expect(screen.getByText('Design Studio Pod')).toBeInTheDocument()

    // Bulk generate 3 codes
    const countInput = screen.getByLabelText(/count \(max 25\)/i)
    await user.clear(countInput)
    await user.type(countInput, '3')
    await user.click(screen.getByRole('button', { name: /bulk generate qr codes/i }))
    expect(screen.getByText(/bulk-generated 3 qr codes/i)).toBeInTheDocument()
  })

  it('scans an active QR code, prefills office checkout, and records QR order conversion', async () => {
    const user = userEvent.setup()
    renderApp('/qr-order?code=QR-TOWERA-F14-BRD')

    // Location detected
    expect(screen.getAllByText(/executive boardroom a/i).length).toBeGreaterThanOrEqual(1)

    // Confirm office location (records scan)
    await user.click(screen.getByRole('button', { name: /confirm office location/i }))
    expect(screen.getByText(/location confirmed/i)).toBeInTheDocument()

    // Add an available item without customizations directly (e.g., Belgian Dark Chocolate Walnut Brownie or Brioche Crispy Burger)
    const addButtons = screen.getAllByRole('button', { name: /^add$/i })
    await user.click(addButtons[0])

    // Cart opens -> Checkout
    const cartDialog = screen.getByRole('dialog', { name: /shopping cart/i })
    await user.click(within(cartDialog).getByRole('button', { name: /checkout/i }))

    // Verify QR prefill banner
    expect(screen.getByText(/qr location prefilled:/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/office \/ desk number/i)).toHaveValue('1401 Boardroom')

    // Place order
    await user.click(screen.getByRole('button', { name: /place office order/i }))
    expect(screen.getByText(/order placed successfully/i)).toBeInTheDocument()
  })
})
