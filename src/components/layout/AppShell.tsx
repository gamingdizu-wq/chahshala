import { useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Award,
  Bell,
  Building2,
  CalendarClock,
  ChefHat,
  Clock,
  Headphones,
  Layers,
  LayoutDashboard,
  Mail,
  Menu,
  MessageCircle,
  QrCode,
  Radio,
  Search,
  ShoppingBag,
  Store,
  Truck,
  UserCircle2,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { useIntegrations } from '@/context/integrations-context'
import { useOrdering } from '@/context/ordering-context'
import { cn } from '@/lib/utils'
import { buildWhatsAppSupportUrl } from '@/lib/whatsapp'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CartDrawer } from '@/components/ordering/CartDrawer'

export interface NavItem {
  to: string
  label: string
  icon: ReactNode
}

const CURRENT_YEAR = new Date().getFullYear()

const PRIMARY_NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Storefront', icon: <Store className="h-4 w-4" /> },
  { to: '/menu', label: 'Menu', icon: <UtensilsCrossed className="h-4 w-4" /> },
  { to: '/combos', label: 'Combos', icon: <Layers className="h-4 w-4" /> },
  { to: '/checkout', label: 'Checkout', icon: <ShoppingBag className="h-4 w-4" /> },
  { to: '/track', label: 'Track', icon: <Radio className="h-4 w-4" /> },
  { to: '/admin', label: 'Admin', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/kitchen', label: 'Kitchen', icon: <ChefHat className="h-4 w-4" /> },
  { to: '/delivery', label: 'Delivery', icon: <Truck className="h-4 w-4" /> },
]

const NAV_ITEMS: NavItem[] = [
  ...PRIMARY_NAV_ITEMS,
  { to: '/plans', label: 'Plans', icon: <CalendarClock className="h-4 w-4" /> },
  { to: '/rewards', label: 'Rewards', icon: <Award className="h-4 w-4" /> },
  { to: '/qr-order', label: 'QR Desk', icon: <QrCode className="h-4 w-4" /> },
]

export interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const location = useLocation()
  const { totals, setCartOpen, selectedBuilding, businessConfig } = useOrdering()
  const { unreadNotificationsCount } = useIntegrations()
  const { isAuthenticated, user } = useAuth()

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Crisp Swiss Boutique Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#111111]/10 bg-white/95 backdrop-blur-md">
        <div className="w-full px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex shrink-0 items-center gap-2.5">
              <Link
                to="/"
                className="flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111111] p-1.5 shadow-sm">
                  <img
                    src="/images/chahshala-logo.png"
                    alt="Chahshala logo"
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="font-logo text-base font-black uppercase tracking-tight whitespace-nowrap text-[#111111] sm:text-lg">
                  Chah<span className="text-[#213B32]">shala</span>
                </span>
              </Link>
            </div>

            <nav aria-label="Main navigation" className="hidden lg:flex min-w-0 flex-1 items-center justify-center gap-0.5 xl:gap-1">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const isActive =
                  item.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.to)
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={cn(
                      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide transition-all xl:px-3 xl:text-xs',
                      isActive
                        ? 'bg-[#111111] text-white'
                        : 'text-[#525252] hover:text-[#111111] hover:bg-[#111111]/5',
                    )}
                  >
                    <span className="hidden xl:inline-flex shrink-0 opacity-85">{item.icon}</span>
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex rounded-full px-2"
              >
                <Link to="/menu" aria-label="Search menu">
                  <Search className="h-4 w-4 text-[var(--text-secondary)]" />
                </Link>
              </Button>

              <Button
                asChild
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex rounded-full px-2"
              >
                <Link
                  to="/support"
                  aria-label={`Support and notifications (${unreadNotificationsCount} unread)`}
                  className="relative"
                >
                  <Bell className="h-4 w-4 text-[var(--text-secondary)]" />
                  {unreadNotificationsCount > 0 && (
                    <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
                      {unreadNotificationsCount}
                    </Badge>
                  )}
                </Link>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCartOpen(true)}
                aria-label={`Open shopping cart with ${totals.itemCount} items`}
                className="relative rounded-full px-2"
              >
                <ShoppingBag className="h-4 w-4 text-[var(--text-primary)]" />
                <Badge
                  variant="accent"
                  className="ml-0.5 px-1.5 py-0 text-[10px] font-bold"
                >
                  {totals.itemCount}
                </Badge>
              </Button>

              <Button asChild variant="primary" size="sm" className="rounded-full px-3 sm:px-4">
                <Link to={isAuthenticated ? '/profile' : '/auth'}>
                  <UserCircle2 className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {isAuthenticated ? user?.fullName?.split(' ')[0] || 'Profile' : 'Sign In'}
                  </span>
                </Link>
              </Button>

              <Button
                type="button"
                variant="glass"
                size="icon"
                className="h-9 w-9 lg:hidden"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>

          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.nav
                aria-label="Mobile navigation"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="glass-surface-strong mt-2 rounded-2xl p-3 lg:hidden"
              >
                <div className="mb-2 flex items-center gap-2 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                  <Building2 className="h-3.5 w-3.5 text-[var(--primary)]" />
                  <span>{selectedBuilding.name}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {[
                    ...NAV_ITEMS,
                    {
                      to: '/support',
                      label: 'Support & Alerts',
                      icon: <Headphones className="h-4 w-4" />,
                    },
                  ].map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition',
                          isActive
                            ? 'bg-[var(--bg-coral)] text-[var(--primary)] border border-[var(--primary)]/30'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] border border-transparent',
                        )
                      }
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          'relative z-10 flex-1',
          location.pathname === '/' ? 'px-0 py-0' : 'px-4 py-4 sm:px-6 sm:py-6 lg:px-8',
        )}
      >
        <div className="w-full min-w-0">{children}</div>
      </main>

      {/* Foodie Warm Crimson-Espresso Editorial Footer */}
      <footer
        style={{
          backgroundImage: 'linear-gradient(180deg, #3B0D18 0%, #24070E 100%)',
        }}
        className="relative z-10 mt-14 overflow-hidden text-white"
      >
        <div className="w-full px-4 pt-12 pb-6 sm:px-8 lg:px-12">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#213B32] p-1.5">
                  <img
                    src="/images/chahshala-logo.png"
                    alt="Chahshala logo"
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="font-logo text-lg font-black uppercase tracking-tight text-white">
                  Chah<span className="text-[#E5BF48]">shala</span>
                </span>
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Corporate Kitchen
                </span>
              </div>
              <p className="font-editorial text-base text-white/80 leading-relaxed max-w-sm">
                Serving IThum Tower, Cyber Park Towers A &amp; B, and commercial business
                complexes with fresh desk-delivered chai &amp; meals.
              </p>
            </div>

            <div className="space-y-2.5 text-xs text-white/75">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">
                Contact &amp; Hours
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-[#E5BF48]" />
                <span>{businessConfig.openHoursLabel}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#213B32]" />
                <span>{businessConfig.supportEmail}</span>
              </p>
            </div>

            <div className="flex flex-col justify-between gap-4 md:items-end">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link to="/menu" className="text-xs font-bold uppercase tracking-wider text-white/85 hover:text-[#E5BF48] transition">
                  Full Menu
                </Link>
                <Link to="/plans" className="text-xs font-bold uppercase tracking-wider text-white/85 hover:text-[#E5BF48] transition">
                  Plans
                </Link>
                <Link to="/rewards" className="text-xs font-bold uppercase tracking-wider text-white/85 hover:text-[#E5BF48] transition">
                  Rewards
                </Link>
                <Link to="/qr-order" className="text-xs font-bold uppercase tracking-wider text-white/85 hover:text-[#E5BF48] transition">
                  QR Desk
                </Link>
                <Link to="/checkout" className="text-xs font-bold uppercase tracking-wider text-white/85 hover:text-[#E5BF48] transition">
                  Checkout
                </Link>
                <a
                  href={buildWhatsAppSupportUrl(
                    businessConfig.whatsappBusinessNumber,
                    selectedBuilding.name,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-[#249B62] px-3 py-1 text-xs font-bold text-white hover:bg-[#1e8352] transition"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp Support
                </a>
              </div>
              <p className="text-[11px] text-white/50">
                © {CURRENT_YEAR} {businessConfig.brandName}. All rights reserved.
              </p>
            </div>
          </div>
        </div>

        {/* Centered Giant Cropped Wordmark + Tilted Mustard-Gold Sticker Tagging Top-Right of Final 'A' */}
        <div className="relative flex w-full justify-center overflow-hidden px-4 pt-6 sm:px-8 sm:pt-20 lg:px-12">
          <div className="relative flex flex-col items-center sm:inline-block">
            <motion.div
              initial={{ opacity: 0, scale: 0.8, rotate: -14 }}
              whileInView={{ opacity: 1, scale: 1, rotate: -6 }}
              viewport={{ once: false, amount: 0.05 }}
              transition={{ type: 'spring', stiffness: 240, damping: 16, delay: 0.12 }}
              className="z-10 mb-3 self-end sm:mb-0 sm:absolute sm:-right-14 sm:-top-14"
            >
              <Link
                to="/menu"
                className="block rounded-2xl bg-[#E5BF48] px-4 py-2.5 text-[#111111] shadow-lg transition hover:rotate-6 hover:scale-105"
              >
                <p className="font-editorial text-base sm:text-lg font-normal leading-tight">
                  Fresh desk delivery
                </p>
                <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-widest underline underline-offset-2">
                  Order Menu
                </span>
              </Link>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: false, amount: 0.05 }}
              transition={{ type: 'spring', stiffness: 180, damping: 20, mass: 0.9 }}
              className="pointer-events-none select-none text-center font-watermark text-[11.5vw] sm:text-[8rem] lg:text-[9rem] font-black uppercase tracking-tighter text-white leading-[0.82] pb-2"
            >
              CHAHSHALA
            </motion.div>
          </div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  )
}
