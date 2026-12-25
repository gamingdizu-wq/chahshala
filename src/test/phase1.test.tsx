import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '@/lib/theme'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassInput } from '@/components/ui/input'
import { GlassModal } from '@/components/ui/modal'
import { EmptyState, ErrorState } from '@/components/ui/states'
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

function ModalHarness() {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <Button type="button" onClick={() => setOpen(true)}>
        Open Glass Modal
      </Button>
      <GlassModal
        open={open}
        onOpenChange={setOpen}
        title="Office Location Modal"
        description="Reusable accessible dialog"
      >
        <Button type="button" onClick={() => setOpen(false)}>
          Confirm Close
        </Button>
      </GlassModal>
    </div>
  )
}

describe('Phase 1 — Design System & Responsive Shell', () => {
  it('formats INR currency cleanly', () => {
    expect(formatCurrency(239)).toContain('239')
    expect(formatCurrency(1499.5)).toContain('1,499.5')
  })

  it('renders reusable UI primitives with accessible attributes', async () => {
    const user = userEvent.setup()
    const handleRetry = vi.fn()

    render(
      <div>
        <Badge variant="veg">Pure Veg</Badge>
        <Button loading>Saving</Button>
        <GlassInput label="Tower Name" error="Required field" />
        <EmptyState title="Empty" description="Nothing here" />
        <ErrorState message="Network failed" onRetry={handleRetry} />
      </div>,
    )

    expect(screen.getByText('Pure Veg')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled()
    expect(screen.getByLabelText(/tower name/i)).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getAllByRole('alert')).toHaveLength(2)
    expect(screen.getByText('Required field')).toBeInTheDocument()
    expect(screen.getByText('Network failed')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(handleRetry).toHaveBeenCalledTimes(1)
  })

  it('enforces clean light theme without dark mode toggle', () => {
    localStorage.setItem('aetherbite-theme', 'dark')
    renderApp('/')

    expect(document.documentElement.classList.contains('light')).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(screen.queryByRole('button', { name: /switch to dark mode/i })).not.toBeInTheDocument()
  })

  it('opens and closes GlassModal cleanly', async () => {
    const user = userEvent.setup()
    render(<ModalHarness />)

    await user.click(screen.getByRole('button', { name: /open glass modal/i }))
    expect(screen.getByText(/office location modal/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /confirm close/i }))
    expect(screen.queryByText(/office location modal/i)).not.toBeInTheDocument()
  })

  it('navigates across app shell routes cleanly', async () => {
    const user = userEvent.setup()
    renderApp('/')

    await user.click(screen.getByRole('link', { name: /admin/i }))
    expect(screen.getByText(/admin business dashboard/i)).toBeInTheDocument()
  })
})
