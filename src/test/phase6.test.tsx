import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { DEFAULT_INITIAL_ORDERS, PRODUCTS } from '@/data/catalog'
import {
  calculateCustomComboPrice,
  computeAffordableAlternatives,
  computeSmartRecommendations,
  getMealPeriodForHour,
} from '@/lib/recommendations'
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

describe('Phase 6 — AI Recommendations & Smart Combo Builder', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('computes time-of-day, availability-filtered, and affordable recommendations', () => {
    expect(getMealPeriodForHour(8)).toBe('breakfast')
    expect(getMealPeriodForHour(13)).toBe('lunch')
    expect(getMealPeriodForHour(17)).toBe('evening')
    expect(getMealPeriodForHour(21)).toBe('dinner')

    const recs = computeSmartRecommendations({
      products: PRODUCTS,
      orders: DEFAULT_INITIAL_ORDERS,
      favouriteIds: ['prod-101'],
      buildingName: 'Cyber Park Tower A',
      cartItems: [],
      mealPeriod: 'lunch',
      limit: 6,
    })

    // Unavailable product (prod-112) must never be recommended
    expect(recs.some((r) => r.product.id === 'prod-112')).toBe(false)
    expect(recs.length).toBeGreaterThan(0)

    const cheaper = computeAffordableAlternatives({
      products: PRODUCTS,
      targetProduct: PRODUCTS.find((p) => p.id === 'prod-108')!, // ₹379 veg pizza
    })
    expect(cheaper.length).toBeGreaterThan(0)
    expect(
      cheaper.every((p) => (p.discountedPrice ?? p.price) < 379 && p.dietaryType === 'veg'),
    ).toBe(true)
  })

  it('calculates individual vs combo discount tiers cleanly', () => {
    const p1 = PRODUCTS[0] // 239
    const p2 = PRODUCTS[4] // 99
    const p3 = PRODUCTS[10] // 149

    const twoItemCombo = calculateCustomComboPrice([
      { product: p1, quantity: 1 },
      { product: p2, quantity: 1 },
    ])
    expect(twoItemCombo.individualTotal).toBe(338)
    expect(twoItemCombo.discountPercent).toBe(12)
    expect(twoItemCombo.comboPrice).toBeLessThan(338)

    const threeItemCombo = calculateCustomComboPrice([
      { product: p1, quantity: 1 },
      { product: p2, quantity: 1 },
      { product: p3, quantity: 1 },
    ])
    expect(threeItemCombo.discountPercent).toBe(18)
  })

  it('allows adding a curated combo and building a custom combo in /combos', async () => {
    const user = userEvent.setup()
    renderApp('/combos')

    expect(screen.getByText(/curated office combos/i)).toBeInTheDocument()

    // Add first curated combo
    const addComboBtns = screen.getAllByRole('button', { name: /add combo to cart/i })
    await user.click(addComboBtns[0])

    const cartDialog = screen.getByRole('dialog', { name: /shopping cart/i })
    expect(within(cartDialog).getAllByText(/combo: desk crunch burger/i)).toHaveLength(2)
    await user.click(within(cartDialog).getByRole('button', { name: /close cart/i }))

    // Build custom 2-item combo
    const addCustomButtons = screen.getAllByRole('button', {
      name: /add one .* to custom combo/i,
    })
    await user.click(addCustomButtons[0])
    await user.click(addCustomButtons[1])

    const buildBtn = screen.getByRole('button', { name: /build & add combo/i })
    expect(buildBtn).toBeEnabled()
    await user.click(buildBtn)

    expect(screen.getByText(/custom combo added to your cart/i)).toBeInTheDocument()
  })

  it('creates a new combo in Admin Combos & Offers and shows it in /combos', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /combos & offers/i }))
    await user.type(screen.getByLabelText(/combo name/i), 'Friday Sprint Chai Pack')
    await user.click(screen.getByRole('button', { name: /create combo/i }))

    expect(screen.getByText('Friday Sprint Chai Pack')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /^combos$/i }))
    expect(screen.getByText('Friday Sprint Chai Pack')).toBeInTheDocument()
  })

  it('edits and deletes Today\'s Special Offers coupons in Admin Combos & Offers', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /combos & offers/i }))
    await user.click(screen.getByRole('button', { name: /edit coupon office15/i }))

    const titleInput = screen.getByLabelText(/offer title/i)
    await user.clear(titleInput)
    await user.type(titleInput, '20% VIP Office Perk')
    await user.click(screen.getByRole('button', { name: /save coupon changes/i }))

    expect(screen.getByText(/coupon office15 updated/i)).toBeInTheDocument()

    // Storefront reflects updated coupon title
    await user.click(screen.getByRole('link', { name: /storefront/i }))
    expect(screen.getByText('20% VIP Office Perk')).toBeInTheDocument()

    // Delete coupon from Admin and confirm removal on Storefront
    await user.click(screen.getByRole('link', { name: /^admin$/i }))
    await user.click(screen.getByRole('button', { name: /combos & offers/i }))
    await user.click(screen.getByRole('button', { name: /delete coupon office15/i }))

    await user.click(screen.getByRole('link', { name: /storefront/i }))
    expect(screen.queryByText('OFFICE15')).not.toBeInTheDocument()
  })
})
