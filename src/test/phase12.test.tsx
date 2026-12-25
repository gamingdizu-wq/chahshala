import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import {
  computeAverageRating,
  renderWhatsappTemplate,
  validateSupportTicketInput,
} from '@/lib/integrations'
import { ThemeProvider } from '@/lib/theme'
import { App } from '@/App'

function renderApp(initialRoute = '/support') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('Phase 12 — Integrations, Notifications, Support & Community', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders WhatsApp templates, validates tickets, and computes approved rating averages', () => {
    const rendered = renderWhatsappTemplate(
      'Hi {{customer}}, order {{orderId}} for {{building}} is {{eta}}m.',
      { customer: 'Ananya', orderId: 'AB-101', building: 'Tower A', eta: 14 },
    )
    expect(rendered).toBe('Hi Ananya, order AB-101 for Tower A is 14m.')

    const bad = validateSupportTicketInput({
      customerName: 'Sam',
      contact: '',
      subject: 'Hi',
      message: 'short',
      category: 'Other',
    })
    expect(bad.ok).toBe(false)

    const good = validateSupportTicketInput({
      customerName: 'Sam',
      contact: '9876543210',
      subject: 'Missing beverage',
      message: 'Cold brew coffee was not packed with my bowl.',
      category: 'Missing Item',
    })
    expect(good.ok).toBe(true)

    const avg = computeAverageRating([
      {
        id: '1',
        customerName: 'A',
        companyAndTower: 'T1',
        rating: 5,
        comment: 'Great',
        orderedItem: 'Bowl',
        dateLabel: 'Today',
        isApproved: true,
      },
      {
        id: '2',
        customerName: 'B',
        companyAndTower: 'T2',
        rating: 4,
        comment: 'Good',
        orderedItem: 'Wrap',
        dateLabel: 'Today',
        isApproved: true,
      },
      {
        id: '3',
        customerName: 'C',
        companyAndTower: 'T3',
        rating: 1,
        comment: 'Spam',
        orderedItem: 'Tea',
        dateLabel: 'Today',
        isApproved: false,
      },
    ])
    expect(avg.average).toBe(4.5)
    expect(avg.approvedCount).toBe(2)
  })

  it('submits a support ticket, marks notifications read in /support, and manages integrations in /admin', async () => {
    const user = userEvent.setup({ delay: null })
    renderApp('/support')

    expect(screen.getByText(/help desk, notifications & campus reviews/i)).toBeInTheDocument()

    // Mark notification read
    await user.click(screen.getByRole('button', { name: /mark all read/i }))
    expect(
      screen.getByLabelText(/support and notifications \(0 unread\)/i),
    ).toBeInTheDocument()

    // Submit support ticket
    await user.type(screen.getByLabelText(/support contact/i), '+91 98111 22334')
    await user.type(screen.getByLabelText(/ticket subject/i), 'Extra dip missing')
    await user.type(
      screen.getByLabelText(/ticket message/i),
      'Please send chipotle dip to Tower A Floor 5.',
    )
    await user.click(screen.getByRole('button', { name: /submit support ticket/i }))
    expect(screen.getByText(/TKT-2026-002 submitted/i)).toBeInTheDocument()

    // Publish meal review
    await user.type(screen.getByLabelText(/reviewer name/i), 'Rohan Verma')
    await user.type(screen.getByLabelText(/reviewer tower/i), 'NovaPay, Tower B')
    await user.type(screen.getByLabelText(/reviewed dish/i), 'Paneer Tikka Rice Bowl')
    await user.type(
      screen.getByLabelText(/review comment/i),
      'Arrived piping hot at my desk in 15 minutes!',
    )
    await user.click(screen.getByRole('button', { name: /publish review/i }))
    expect(screen.getByText(/your dining review is now live/i)).toBeInTheDocument()

    // Navigate to Admin -> Integrations & Support
    await user.click(screen.getByRole('link', { name: /^admin$/i }))
    await user.click(screen.getByRole('button', { name: /integrations & support/i }))
    expect(screen.getByText(/zero frontend secrets/i)).toBeInTheDocument()

    // Verify sandbox Razorpay entry
    await user.click(screen.getByRole('button', { name: /record verified transaction/i }))
    expect(screen.getByText(/verified cleanly/i)).toBeInTheDocument()

    // WhatsApp & Notifications
    await user.click(screen.getByRole('button', { name: /whatsapp & alerts/i }))
    await user.click(screen.getByRole('button', { name: /send whatsapp template/i }))
    expect(screen.getByText(/whatsapp template queued/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/notification title/i), 'Kitchen On-Time')
    await user.type(
      screen.getByLabelText(/notification body/i),
      'All Tower B lunch bowls running smoothly.',
    )
    await user.click(screen.getByRole('button', { name: /dispatch notification/i }))
    expect(screen.getByText(/EMAIL notification dispatched/i)).toBeInTheDocument()

    // Support ticket resolution
    await user.click(screen.getByRole('button', { name: /support tickets/i }))
    await user.click(screen.getAllByRole('button', { name: /^resolved$/i })[0])
    expect(screen.getByText(/updated to Resolved/i)).toBeInTheDocument()

    // Publish announcement and see it on Storefront
    await user.click(screen.getByRole('button', { name: /reviews & notices/i }))
    await user.type(screen.getByLabelText(/announcement title/i), 'Matcha Bar Open')
    await user.type(
      screen.getByLabelText(/announcement message/i),
      'Iced Uji Matcha now pouring until 6 PM.',
    )
    await user.click(screen.getByRole('button', { name: /publish announcement/i }))
    expect(screen.getByText(/announcement "Matcha Bar Open" published/i)).toBeInTheDocument()

    // Edit the published announcement
    await user.click(screen.getByRole('button', { name: /edit matcha bar open/i }))
    const titleInput = screen.getByLabelText(/announcement title/i)
    await user.clear(titleInput)
    await user.type(titleInput, 'Matcha Bar Pro')
    await user.click(screen.getByRole('button', { name: /save changes/i }))
    expect(screen.getByText(/announcement "Matcha Bar Pro" updated/i)).toBeInTheDocument()

    // Verify updated title on Storefront
    await user.click(screen.getByRole('link', { name: /storefront/i }))
    expect(screen.getByText(/Matcha Bar Pro:/i)).toBeInTheDocument()

    // Delete the announcement from Admin and verify removal on Storefront
    await user.click(screen.getByRole('link', { name: /^admin$/i }))
    await user.click(screen.getByRole('button', { name: /integrations & support/i }))
    await user.click(screen.getByRole('button', { name: /reviews & notices/i }))
    await user.click(screen.getByRole('button', { name: /delete matcha bar pro/i }))
    expect(screen.getByText(/announcement "Matcha Bar Pro" deleted/i)).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /storefront/i }))
    expect(screen.queryByText(/Matcha Bar Pro:/i)).not.toBeInTheDocument()
  }, 25000)
})
