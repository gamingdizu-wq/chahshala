import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { BUILDINGS, COUPONS } from '@/data/catalog'
import { calculateCartTotals } from '@/lib/pricing'
import { ThemeProvider } from '@/lib/theme'
import { buildWhatsAppOrderMessage, buildWhatsAppOrderUrl } from '@/lib/whatsapp'
import type { CartItem, OrderRecord } from '@/types/ordering'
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

describe('Phase 2 — Customer Ordering, Cart, Office Delivery & WhatsApp', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('calculates subtotal, percentage coupon cap, building delivery, tax, and pickup waiver', () => {
    const items: CartItem[] = [
      {
        cartItemId: 'item-1',
        productId: 'prod-101',
        productName: 'Smoked Peri-Peri Paneer Bowl',
        categoryName: 'Corporate Meals',
        dietaryType: 'veg',
        unitBasePrice: 289,
        unitEffectivePrice: 239,
        customizationDelta: 55,
        quantity: 2,
        prepTimeMinutes: 14,
        selectedCustomizations: [],
        specialInstructions: '',
        imageGradient: '',
        imageEmoji: '🍲',
      },
    ]

    const deskTotals = calculateCartTotals({
      items,
      couponCode: 'OFFICE15',
      coupons: COUPONS,
      building: BUILDINGS[0], // deliveryFee 15
      deliveryMode: 'desk',
      minimumOrderAmount: 149,
      taxRatePercent: 5,
    })

    // (239 + 55) * 2 = 588
    expect(deskTotals.subtotal).toBe(588)
    // 15% of 588 = 88.2
    expect(deskTotals.discountAmount).toBe(88.2)
    expect(deskTotals.deliveryFee).toBe(15)
    // 5% of (588 - 88.2 = 499.8) = 24.99
    expect(deskTotals.taxAmount).toBe(24.99)
    expect(deskTotals.totalAmount).toBe(539.79)
    expect(deskTotals.meetsMinimumOrder).toBe(true)

    const pickupTotals = calculateCartTotals({
      items,
      couponCode: 'OFFICE15',
      coupons: COUPONS,
      building: BUILDINGS[0],
      deliveryMode: 'pickup',
      minimumOrderAmount: 149,
      taxRatePercent: 5,
    })
    expect(pickupTotals.deliveryFee).toBe(0)
  })

  it('formats complete WhatsApp order message and URL with all required fields', () => {
    const sampleOrder: OrderRecord = {
      id: 'AB-2026-123456',
      createdAt: '2026-12-06T08:00:00Z',
      status: 'Order Placed',
      items: [
        {
          productId: 'prod-101',
          productName: 'Smoked Peri-Peri Paneer Bowl',
          quantity: 2,
          unitPrice: 239,
          lineTotal: 478,
          customizationsSummary: 'Classic Peri-Peri',
          specialInstructions: 'Less spicy',
        },
      ],
      subtotal: 478,
      discountAmount: 71.7,
      couponCode: 'OFFICE15',
      deliveryFee: 15,
      taxAmount: 20.32,
      totalAmount: 441.62,
      paymentMethod: 'upi',
      deliveryMode: 'desk',
      address: {
        buildingName: 'Cyber Park Tower A',
        towerName: 'Tower A (North Wing)',
        floorNumber: '12',
        officeNumber: '1204-B',
        companyName: 'AetherLabs Tech',
        customerName: 'Rohan Sharma',
        phoneNumber: '9876501234',
        deliveryInstructions: 'Drop at pantry shelf',
      },
      estimatedPrepMinutes: 14,
      estimatedDeliveryMinutes: 20,
    }

    const msg = buildWhatsAppOrderMessage(sampleOrder)
    expect(msg).toContain('AB-2026-123456')
    expect(msg).toContain('Rohan Sharma')
    expect(msg).toContain('9876501234')
    expect(msg).toContain('Smoked Peri-Peri Paneer Bowl')
    expect(msg).toContain('Cyber Park Tower A')
    expect(msg).toContain('Floor: 12')
    expect(msg).toContain('Office No: 1204-B')
    expect(msg).toContain('Drop at pantry shelf')

    const url = buildWhatsAppOrderUrl('919876543210', sampleOrder)
    expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true)
  })

  it('renders homepage sections and navigates to filtered menu categories', async () => {
    const user = userEvent.setup()
    renderApp('/')

    expect(screen.getByRole('heading', { name: /explore our delicious menu/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /featured food products/i })).toBeInTheDocument()
    expect(screen.getByText(/best-selling products/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /today's special offers/i })).toBeInTheDocument()
    expect(screen.getByText(/corporate lunch offers/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /what office teams say/i })).toBeInTheDocument()

    // Click the Coffee category tile on homepage
    await user.click(screen.getByRole('link', { name: /coffee.*single-origin/i }))
    expect(screen.getByText(/artisan cold brew & butter croissant/i)).toBeInTheDocument()
  })

  it('supports menu filtering, sold-out guard, customization, cart coupon, and office checkout', async () => {
    const user = userEvent.setup()
    renderApp('/menu')

    // Unavailable item must have disabled Sold Out button
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled()

    // Filter to Pure Veg
    await user.click(screen.getByRole('button', { name: /pure veg/i }))
    expect(screen.queryByText(/chargrilled chicken protein box/i)).not.toBeInTheDocument()

    // Customize Smoked Peri-Peri Paneer Bowl and add to cart
    const paneerTitle = screen.getByRole('button', {
      name: /^smoked peri-peri paneer bowl$/i,
    })
    await user.click(paneerTitle)

    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /extra fiery/i }))
    await user.click(within(dialog).getByRole('button', { name: /add to cart/i }))

    // Cart drawer opens automatically
    const cartDialog = screen.getByRole('dialog', { name: /shopping cart/i })
    expect(within(cartDialog).getByText(/smoked peri-peri paneer bowl/i)).toBeInTheDocument()

    // Apply OFFICE15 coupon
    await user.click(within(cartDialog).getByRole('button', { name: 'OFFICE15' }))
    expect(within(cartDialog).getByText(/coupon office15 applied/i)).toBeInTheDocument()

    // Proceed to Checkout
    await user.click(within(cartDialog).getByRole('button', { name: /checkout/i }))
    expect(screen.getByText(/confirm your office location/i)).toBeInTheDocument()

    // Place order using autofilled primary saved office address
    await user.click(screen.getByRole('button', { name: /place office order/i }))

    // Confirmation & WhatsApp order button shown
    expect(screen.getByText(/order placed successfully/i)).toBeInTheDocument()
    const waLink = screen.getByRole('link', { name: /send order on whatsapp/i })
    expect(waLink).toHaveAttribute('href', expect.stringContaining('https://wa.me/'))
  })
})
