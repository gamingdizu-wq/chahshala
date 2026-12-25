import fs from 'node:fs'
import path from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '@/lib/theme'
import { App } from '@/App'

function renderRoute(route: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

function collectSourceFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'test') continue
      results.push(...collectSourceFiles(full))
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full)
    }
  }
  return results
}

describe('Phase 14 — End-to-End Route Smoke, Security Hygiene & Deployment Readiness', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('contains zero private server secrets or service_role tokens in client src/', () => {
    const root = process.cwd()
    const files = collectSourceFiles(path.join(root, 'src'))
    const forbidden = [
      'SUPABASE_SERVICE_ROLE_KEY',
      'service_role',
      'sk_live_',
      'rzp_live_',
    ]
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8')
      for (const token of forbidden) {
        expect(content, `Unexpected "${token}" in ${file}`).not.toContain(token)
      }
    }
  })

  it('verifies all Supabase SQL migrations, Edge Functions, and SPA deployment config exist', () => {
    const root = process.cwd()
    const migrationsDir = path.join(root, 'supabase', 'migrations')
    const migrations = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql'))
    expect(migrations.length).toBeGreaterThanOrEqual(11)

    for (const fn of [
      'ai-recommendations',
      'razorpay-verify',
      'whatsapp-dispatch',
      'analytics-forecast',
    ]) {
      expect(
        fs.existsSync(path.join(root, 'supabase', 'functions', fn, 'index.ts')),
      ).toBe(true)
    }

    expect(fs.existsSync(path.join(root, 'vercel.json'))).toBe(true)
    expect(fs.existsSync(path.join(root, '.env.example'))).toBe(true)
  })

  it('renders every customer, ops, kitchen, delivery, support, and admin route cleanly', () => {
    const routes: { path: string; expectedText: RegExp }[] = [
      { path: '/', expectedText: /fresh food/i },
      { path: '/menu', expectedText: /explore all meals, snacks & beverages/i },
      { path: '/combos', expectedText: /curated combos & custom meal builder/i },
      { path: '/plans', expectedText: /meal subscriptions, scheduled, group & bulk catering/i },
      { path: '/rewards', expectedText: /rewards, tiers & employee meal wallet/i },
      { path: '/track', expectedText: /live order tracking/i },
      { path: '/qr-order', expectedText: /scan office qr code to order/i },
      { path: '/kitchen', expectedText: /kitchen queue & preparation timers/i },
      { path: '/delivery', expectedText: /assigned desk & tower deliveries/i },
      { path: '/support', expectedText: /help desk, notifications & campus reviews/i },
      { path: '/auth', expectedText: /customer account & office sign-in/i },
      { path: '/admin', expectedText: /admin business dashboard/i },
    ]

    for (const { path: route, expectedText } of routes) {
      const { unmount } = renderRoute(route)
      expect(screen.getByText(expectedText)).toBeInTheDocument()
      unmount()
    }
  })
})
