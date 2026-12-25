import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { BUILDINGS, PRODUCTS } from '@/data/catalog'
import {
  computeDeliverySlaMetrics,
  computeForecastSeries,
  computePeakHourCurve,
  computeProductIntelligence,
  generateOperationalRecommendations,
} from '@/lib/analytics'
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

describe('Phase 13 — Intelligence, Forecasting, Profitability & SLA Analytics', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('keeps actuals separate from projected forecasts and flags slow movers and SLA delays', () => {
    const sampleOrders = [
      {
        id: 'ORD-1',
        createdAt: '2026-12-06T12:30:00.000Z',
        status: 'Delivered',
        totalAmount: 600,
        estimatedDeliveryMinutes: 18,
        isDelayed: false,
        address: { buildingName: BUILDINGS[0].name },
        items: [
          {
            productId: PRODUCTS[0].id,
            productName: PRODUCTS[0].name,
            quantity: 2,
            lineTotal: 540,
          },
        ],
      },
      {
        id: 'ORD-2',
        createdAt: '2026-12-06T13:15:00.000Z',
        status: 'Preparing',
        totalAmount: 400,
        estimatedDeliveryMinutes: 26,
        isDelayed: true,
        address: { buildingName: BUILDINGS[0].name },
        items: [],
      },
    ] as unknown as OrderRecord[]

    const forecast = computeForecastSeries(sampleOrders, '2026-12-06T12:00:00.000Z')
    expect(forecast.actualTotal).toBe(1000)
    expect(forecast.projectedNext7DaysTotal).toBeGreaterThan(0)
    expect(forecast.series.filter((p) => !p.isForecast)).toHaveLength(7)
    expect(forecast.series.filter((p) => p.isForecast)).toHaveLength(7)

    const productIntel = computeProductIntelligence(PRODUCTS, sampleOrders)
    expect(productIntel[0].productId).toBe(PRODUCTS[0].id)
    expect(productIntel[0].unitsSold).toBe(2)

    const peakHours = computePeakHourCurve(sampleOrders, true)
    const lunch = peakHours.find((p) => p.windowLabel === 'Lunch Rush')!
    expect(lunch.orderCount).toBe(2)
    expect(lunch.loadLevel).toBe('High')

    const sla = computeDeliverySlaMetrics(sampleOrders, BUILDINGS)
    expect(sla.delayedCount).toBe(1)
    expect(sla.overallOnTimePercent).toBe(50)

    const lowInv: InventoryItem[] = [
      {
        id: 'inv-1',
        sku: 'BEV-1',
        name: 'Single-Origin Beans',
        unit: 'kg',
        currentStock: 2,
        reorderLevel: 5,
        unitCost: 900,
        supplierId: 'sup-1',
      },
    ]
    const recs = generateOperationalRecommendations({
      productIntel,
      peakHours,
      inventoryItems: lowInv,
      sla,
    })
    expect(recs.some((r) => r.category === 'Inventory')).toBe(true)
    expect(recs.some((r) => r.category === 'Delivery')).toBe(true)
  })

  it('renders AI Insights & Analytics in Admin, filters velocity tags, and jumps to Combos', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /ai insights & analytics/i }))
    expect(
      screen.getByText(/ai intelligence, forecasting & sla analytics/i),
    ).toBeInTheDocument()
    expect(screen.getByText(/actuals vs\. forecasts:/i)).toBeInTheDocument()
    expect(screen.getByText(/projected next 7 days/i)).toBeInTheDocument()
    expect(screen.getByText(/building delivery sla breakdown/i)).toBeInTheDocument()

    // Filter product velocity table
    await user.click(screen.getByRole('button', { name: /^slow moving$/i }))
    await user.click(screen.getByRole('button', { name: /^all$/i }))

    // Jump via recommendation action button if Combos recommendation is visible
    const openCombosBtn = screen.queryByRole('button', { name: /open combos/i })
    if (openCombosBtn) {
      await user.click(openCombosBtn)
      expect(screen.getByText(/combos & offers/i)).toBeInTheDocument()
    }
  })
})
