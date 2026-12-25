import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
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

describe('Phase 9 — Multi-Building Management, Branch Permissions & Owner Dashboard', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('displays Central Owner rollup, adds a new building, and syncs to Storefront', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /buildings & owner/i }))
    expect(screen.getByText(/all-building revenue/i)).toBeInTheDocument()
    expect(screen.getByText(/best performing building/i)).toBeInTheDocument()

    // Add new building
    await user.click(screen.getByRole('button', { name: /add building/i }))
    const modal = screen.getByRole('dialog')
    await user.type(within(modal).getByLabelText(/building name/i), 'Quantum Cloud Tower')
    await user.type(within(modal).getByLabelText(/tower name/i), 'East Atrium')
    await user.click(within(modal).getByRole('button', { name: /save building/i }))

    expect(screen.getByText('Quantum Cloud Tower')).toBeInTheDocument()

    // Verify new building appears in Storefront delivery selector
    await user.click(screen.getByRole('link', { name: /storefront/i }))
    const bldSelect = screen.getByLabelText(/delivery building/i)
    expect(within(bldSelect).getByText(/quantum cloud tower/i)).toBeInTheDocument()
  })

  it('restricts Branch Managers to only their assigned buildings and orders', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /buildings & owner/i }))
    expect(screen.getByRole('heading', { name: 'Cyber Park Tower A' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Cyber Park Tower B' })).toBeInTheDocument()

    // Switch to Tower A Branch Manager role
    await user.click(screen.getByRole('button', { name: /tower a branch manager/i }))
    expect(screen.getByText(/branch manager scope/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Cyber Park Tower A' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Cyber Park Tower B' })).not.toBeInTheDocument()

    // Switch to Orders tab and confirm only Tower A orders are visible
    await user.click(screen.getByRole('button', { name: /^orders$/i }))
    expect(screen.getByText('AB-2026-410921')).toBeInTheDocument() // Tower A
    expect(screen.queryByText('AB-2026-410884')).not.toBeInTheDocument() // Tower B hidden
  })

  it('edits an existing building in Admin and syncs updated name and delivery status to Storefront', async () => {
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(screen.getByRole('button', { name: /buildings & owner/i }))
    await user.click(screen.getByRole('button', { name: /edit cyber park tower a/i }))

    const modal = screen.getByRole('dialog')
    const nameInput = within(modal).getByLabelText(/building name/i)
    await user.clear(nameInput)
    await user.paste('Ithum Tower C')
    await user.click(within(modal).getByRole('button', { name: /save building/i }))

    expect(screen.getByRole('heading', { name: 'Ithum Tower C' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /storefront/i }))
    const bldSelect = screen.getByLabelText(/delivery building/i)
    expect(within(bldSelect).getByText(/ithum tower c/i)).toBeInTheDocument()
  })
})
