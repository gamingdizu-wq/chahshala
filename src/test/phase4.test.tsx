import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { canTransitionOrderStatus } from '@/lib/order-lifecycle'
import { ThemeProvider } from '@/lib/theme'
import { App } from '@/App'

function renderApp(initialRoute = '/admin') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('Phase 4 — Core Admin Dashboard, Orders, Products, Categories & Settings', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('enforces valid order lifecycle transitions and blocks Delivered -> Preparing', () => {
    expect(canTransitionOrderStatus('Order Placed', 'Order Accepted')).toBe(true)
    expect(canTransitionOrderStatus('Preparing', 'Ready for Pickup')).toBe(true)
    expect(canTransitionOrderStatus('Delivered', 'Preparing')).toBe(false)
    expect(canTransitionOrderStatus('Cancelled', 'Order Accepted')).toBe(false)
  })

  it('renders Admin Overview with computed revenue KPIs and advances an order status', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    expect(screen.getByText(/admin business dashboard/i)).toBeInTheDocument()
    expect(screen.getByText(/net order revenue/i)).toBeInTheDocument()
    expect(screen.getByText(/building-wise revenue/i)).toBeInTheDocument()

    // Switch to Orders tab
    await user.click(screen.getByRole('button', { name: /^orders$/i }))
    expect(screen.getByText('AB-2026-410921')).toBeInTheDocument()

    // Accept the Order Placed order
    await user.click(screen.getByRole('button', { name: /order accepted/i }))
    expect(screen.getByText(/updated to "Order Accepted"/i)).toBeInTheDocument()

    // Open Invoice Modal
    const invoiceBtns = screen.getAllByRole('button', { name: /invoice/i })
    await user.click(invoiceBtns[0])
    expect(screen.getByText(/tax invoice •/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^close$/i }))
  })

  it('adds a new product in Admin and displays it on the Customer Menu', { timeout: 30000 }, async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /^products$/i }))
    await user.click(screen.getByRole('button', { name: /add product/i }))

    const modal = screen.getByRole('dialog')
    const nameInput = within(modal).getByLabelText(/product name/i)
    await user.click(nameInput)
    await user.paste('Matcha Glass Latte')
    const descInput = within(modal).getByLabelText(/short description/i)
    await user.click(descInput)
    await user.paste('Ceremonial Uji matcha over chilled oat milk.')
    await user.click(within(modal).getByRole('button', { name: /save product/i }))

    expect(screen.getByText('Matcha Glass Latte')).toBeInTheDocument()

    // Navigate to Customer Menu and verify it appears automatically
    await user.click(screen.getByRole('link', { name: /^menu$/i }))
    expect(screen.getByText('Matcha Glass Latte')).toBeInTheDocument()
  })

  it('pauses ordering in Business Settings and blocks checkout', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /business settings/i }))
    await user.click(screen.getByRole('button', { name: /pause storefront ordering/i }))
    expect(screen.getByText(/ordering paused/i)).toBeInTheDocument()

    // Add item from Menu and try to checkout
    await user.click(screen.getByRole('link', { name: /^menu$/i }))
    await user.type(screen.getByPlaceholderText(/search dishes/i), 'Paneer Makhani Burger')
    await user.click(screen.getAllByRole('button', { name: /^add$/i })[0])

    const cartDialog = screen.getByRole('dialog', { name: /shopping cart/i })
    const checkoutBtn = within(cartDialog).getByRole('button', { name: /checkout/i })
    if (!checkoutBtn.hasAttribute('disabled')) {
      await user.click(checkoutBtn)
    } else {
      await user.click(within(cartDialog).getByRole('button', { name: /close cart/i }))
      await user.click(screen.getAllByRole('link', { name: /^checkout$/i })[0])
    }

    // In checkout, attempt to submit while ordering is paused
    const submitBtn = screen.queryByRole('button', { name: /place office order/i })
    if (submitBtn && !submitBtn.hasAttribute('disabled')) {
      await user.click(submitBtn)
      expect(screen.getByText(/ordering is currently paused/i)).toBeInTheDocument()
    }
  })

  it('edits hero offer badge and hero image URL from Admin Business Settings', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /business settings/i }))

    const prefixInput = screen.getByLabelText(/hero offer prefix/i)
    const highlightInput = screen.getByLabelText(/hero offer highlight/i)
    const imageUrlInput = screen.getByLabelText(/hero image url/i)
    const sizeInput = screen.getByLabelText(/hero image size/i)
    const posXInput = screen.getByLabelText(/hero position x/i)
    const posYInput = screen.getByLabelText(/hero position y/i)

    await user.clear(prefixInput)
    await user.type(prefixInput, 'Flat')
    await user.clear(highlightInput)
    await user.type(highlightInput, '45% OFF')
    await user.clear(imageUrlInput)
    await user.type(imageUrlInput, '/images/pizza-slice.png')
    await user.clear(sizeInput)
    await user.type(sizeInput, '115')
    await user.clear(posXInput)
    await user.type(posXInput, '12')
    await user.clear(posYInput)
    await user.type(posYInput, '-8')

    // Also edit Limited First-Order Offer banner fields
    const bannerHighlightInput = screen.getByLabelText(/banner highlight/i)
    const bannerCodeInput = screen.getByLabelText(/offer banner code/i)
    await user.clear(bannerHighlightInput)
    await user.type(bannerHighlightInput, '60% OFF')
    await user.clear(bannerCodeInput)
    await user.type(bannerCodeInput, 'FIRST60')

    await user.click(screen.getByRole('button', { name: /save business settings/i }))
    expect(screen.getByText(/business settings updated/i)).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /storefront/i }))
    expect(screen.getByText('Flat')).toBeInTheDocument()
    expect(screen.getByText('45% OFF')).toBeInTheDocument()
    expect(screen.getByText('60% OFF')).toBeInTheDocument()
    expect(screen.getByText(/Use Code: FIRST60/i)).toBeInTheDocument()
    const heroImg = screen.getByAltText(/gourmet burger and golden fries platter/i)
    expect(heroImg).toHaveAttribute('src', '/images/pizza-slice.png')
    expect(heroImg).toHaveStyle({ transform: 'translate(12px, -8px) scale(1.15)' })
  })
})
