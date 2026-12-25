import { useState, type ReactNode } from 'react'
import {
  Award,
  Brain,
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Headphones,
  Layers,
  LayoutDashboard,
  Package,
  QrCode,
  ReceiptIndianRupee,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { useOrdering } from '@/context/ordering-context'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { PageTransition } from '@/components/ui/states'
import { AdminAdvancedOrdersTab } from '@/components/admin/AdminAdvancedOrdersTab'
import { AdminBuildingsTab } from '@/components/admin/AdminBuildingsTab'
import { AdminCategoriesTab } from '@/components/admin/AdminCategoriesTab'
import { AdminCombosTab } from '@/components/admin/AdminCombosTab'
import { AdminCustomersTab } from '@/components/admin/AdminCustomersTab'
import { AdminIntegrationsTab } from '@/components/admin/AdminIntegrationsTab'
import { AdminIntelligenceTab } from '@/components/admin/AdminIntelligenceTab'
import { AdminOperationsTab } from '@/components/admin/AdminOperationsTab'
import { AdminOrdersTab } from '@/components/admin/AdminOrdersTab'
import { AdminOverviewTab } from '@/components/admin/AdminOverviewTab'
import { AdminProductsTab } from '@/components/admin/AdminProductsTab'
import { AdminQrTab } from '@/components/admin/AdminQrTab'
import { AdminRetentionTab } from '@/components/admin/AdminRetentionTab'
import { AdminSettingsTab } from '@/components/admin/AdminSettingsTab'

type AdminSection =
  | 'overview'
  | 'orders'
  | 'products'
  | 'categories'
  | 'combos'
  | 'advanced'
  | 'retention'
  | 'operations'
  | 'integrations'
  | 'analytics'
  | 'buildings'
  | 'customers'
  | 'qr'
  | 'settings'

type AdminGroup = 'Store & Daily' | 'Offers & Growth' | 'Finance & Insights'

const ADMIN_NAV: { id: AdminSection; label: string; group: AdminGroup; icon: ReactNode }[] = [
  { id: 'overview', label: 'Overview', group: 'Store & Daily', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'orders', label: 'Orders', group: 'Store & Daily', icon: <ShoppingBag className="h-4 w-4" /> },
  { id: 'products', label: 'Products', group: 'Store & Daily', icon: <Package className="h-4 w-4" /> },
  { id: 'categories', label: 'Categories', group: 'Store & Daily', icon: <FolderKanban className="h-4 w-4" /> },
  { id: 'qr', label: 'QR Codes', group: 'Store & Daily', icon: <QrCode className="h-4 w-4" /> },
  { id: 'settings', label: 'Business Settings', group: 'Store & Daily', icon: <Settings className="h-4 w-4" /> },
  { id: 'combos', label: 'Combos & Offers', group: 'Offers & Growth', icon: <Layers className="h-4 w-4" /> },
  { id: 'advanced', label: 'Plans & Bulk', group: 'Offers & Growth', icon: <CalendarClock className="h-4 w-4" /> },
  { id: 'retention', label: 'Wallets & Retention', group: 'Offers & Growth', icon: <Award className="h-4 w-4" /> },
  { id: 'customers', label: 'Customers', group: 'Offers & Growth', icon: <Users className="h-4 w-4" /> },
  { id: 'operations', label: 'Inventory & Finance', group: 'Finance & Insights', icon: <ReceiptIndianRupee className="h-4 w-4" /> },
  { id: 'buildings', label: 'Buildings & Owner', group: 'Finance & Insights', icon: <Building2 className="h-4 w-4" /> },
  { id: 'analytics', label: 'AI Insights & Analytics', group: 'Finance & Insights', icon: <Brain className="h-4 w-4" /> },
  { id: 'integrations', label: 'Integrations & Support', group: 'Finance & Insights', icon: <Headphones className="h-4 w-4" /> },
]

const ADMIN_GROUPS: AdminGroup[] = ['Store & Daily', 'Offers & Growth', 'Finance & Insights']

export function AdminDashboardPage() {
  const { isSupabaseLive, hasRole, signInDemoCustomer } = useAuth()
  const { orders, products, categories } = useOrdering()

  const [section, setSection] = useState<AdminSection>('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const isAuthorizedAdmin = hasRole([
    'super_admin',
    'business_owner',
    'branch_manager',
    'kitchen_manager',
    'delivery_manager',
    'finance_manager',
  ])

  const pendingCount = orders.filter((o) => o.status === 'Order Placed').length

  return (
    <PageTransition className="space-y-6">
      {/* Top Banner */}
      <GlassCard variant="elevated" glowBorder className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">Core Admin Operations</Badge>
            {pendingCount > 0 && (
              <Badge variant="warning">{pendingCount} New Order(s)</Badge>
            )}
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-extrabold sm:text-3xl">
            Admin Business Dashboard
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Manage live orders, products ({products.length}), categories ({categories.length}),
            customers, and business rules in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="glass" size="sm" onClick={() => setSection('orders')}>
            Live Orders
          </Button>
          <Button type="button" variant="glass" size="sm" onClick={() => setSection('products')}>
            Menu Items
          </Button>
          <Button type="button" variant="glass" size="sm" onClick={() => setSection('settings')}>
            Hero &amp; Store Settings
          </Button>
          {!isSupabaseLive && !isAuthorizedAdmin && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => signInDemoCustomer('super_admin')}
            >
              <ShieldCheck className="h-4 w-4" />
              Activate Demo Admin Role
            </Button>
          )}
        </div>
      </GlassCard>

      {/* Collapsible Sidebar + Content Layout */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside
          aria-label="Admin dashboard sections"
          className={cn(
            'glass-surface rounded-2xl p-3 transition-all duration-200 shrink-0',
            sidebarCollapsed ? 'lg:w-20' : 'lg:w-64',
          )}
        >
          <div className="mb-2 hidden lg:flex items-center justify-between px-2">
            {!sidebarCollapsed && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Workspace
              </span>
            )}
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              aria-label={sidebarCollapsed ? 'Expand admin sidebar' : 'Collapse admin sidebar'}
              onClick={() => setSidebarCollapsed((c) => !c)}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </Button>
          </div>

          <nav className="space-y-4">
            {ADMIN_GROUPS.map((group) => (
              <div key={group} className="space-y-1">
                {!sidebarCollapsed && (
                  <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {group}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
                  {ADMIN_NAV.filter((item) => item.group === group).map((item) => {
                    const active = section === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id)}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer',
                          active
                            ? 'bg-[var(--primary)] text-white shadow-sm'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                          sidebarCollapsed && 'lg:justify-center lg:px-2',
                        )}
                      >
                        {item.icon}
                        {!sidebarCollapsed && <span>{item.label}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          {section === 'overview' && (
            <AdminOverviewTab
              onJumpToOrders={() => setSection('orders')}
              onJumpToProducts={() => setSection('products')}
            />
          )}
          {section === 'orders' && <AdminOrdersTab />}
          {section === 'products' && <AdminProductsTab />}
          {section === 'categories' && <AdminCategoriesTab />}
          {section === 'combos' && <AdminCombosTab />}
          {section === 'advanced' && <AdminAdvancedOrdersTab />}
          {section === 'retention' && <AdminRetentionTab />}
          {section === 'operations' && <AdminOperationsTab />}
          {section === 'integrations' && <AdminIntegrationsTab />}
          {section === 'analytics' && (
            <AdminIntelligenceTab
              onJumpToCombos={() => setSection('combos')}
              onJumpToOperations={() => setSection('operations')}
            />
          )}
          {section === 'buildings' && <AdminBuildingsTab />}
          {section === 'customers' && <AdminCustomersTab />}
          {section === 'qr' && <AdminQrTab />}
          {section === 'settings' && <AdminSettingsTab />}
        </div>
      </div>
    </PageTransition>
  )
}
