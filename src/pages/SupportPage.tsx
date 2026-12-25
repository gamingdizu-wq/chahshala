import { useMemo, useState, type FormEvent } from 'react'
import {
  Bell,
  CheckCircle2,
  Headphones,
  Megaphone,
  MessageSquarePlus,
  Star,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { useIntegrations } from '@/context/integrations-context'
import { useOrdering } from '@/context/ordering-context'
import { computeAverageRating } from '@/lib/integrations'
import type { SupportTicketCategory } from '@/types/integrations'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { PageTransition } from '@/components/ui/states'

const TICKET_CATEGORIES: SupportTicketCategory[] = [
  'Order Delay',
  'Missing Item',
  'Billing / GST',
  'Corporate Catering',
  'Other',
]

export function SupportPage() {
  const { user } = useAuth()
  const { orders } = useOrdering()
  const {
    supportTickets,
    reviews,
    announcements,
    notifications,
    createSupportTicket,
    submitCustomerReview,
    markNotificationRead,
    markAllNotificationsRead,
  } = useIntegrations()

  const [customerName, setCustomerName] = useState(
    () => user?.fullName || 'Campus Diner',
  )
  const [contact, setContact] = useState(() => user?.phoneNumber || user?.email || '')
  const [orderId, setOrderId] = useState('')
  const [category, setCategory] = useState<SupportTicketCategory>('Order Delay')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [ticketNotice, setTicketNotice] = useState<{
    type: 'ok' | 'err'
    text: string
  } | null>(null)

  const [revName, setRevName] = useState(() => user?.fullName || '')
  const [revCompany, setRevCompany] = useState('')
  const [revRating, setRevRating] = useState('5')
  const [revItem, setRevItem] = useState('')
  const [revComment, setRevComment] = useState('')
  const [revNotice, setRevNotice] = useState<{
    type: 'ok' | 'err'
    text: string
  } | null>(null)

  const activeAnnouncements = useMemo(
    () => announcements.filter((a) => a.isActive),
    [announcements],
  )

  const approvedReviews = useMemo(
    () => reviews.filter((r) => r.isApproved),
    [reviews],
  )

  const ratingStats = useMemo(
    () => computeAverageRating(reviews),
    [reviews],
  )

  const handleCreateTicket = (e: FormEvent) => {
    e.preventDefault()
    const res = createSupportTicket({
      customerName,
      contact,
      orderId,
      category,
      subject,
      message,
    })
    if (!res.ok) {
      setTicketNotice({ type: 'err', text: res.error ?? 'Could not submit query.' })
      return
    }
    setSubject('')
    setMessage('')
    setTicketNotice({
      type: 'ok',
      text: `Support ticket ${res.ticket?.ticketNumber} submitted. Our campus desk will reply shortly.`,
    })
  }

  const handleSubmitReview = (e: FormEvent) => {
    e.preventDefault()
    const res = submitCustomerReview({
      customerName: revName,
      companyAndTower: revCompany,
      rating: Number(revRating),
      comment: revComment,
      orderedItem: revItem,
    })
    if (!res.ok) {
      setRevNotice({ type: 'err', text: res.error ?? 'Could not submit review.' })
      return
    }
    setRevComment('')
    setRevItem('')
    setRevNotice({ type: 'ok', text: 'Thank you! Your dining review is now live.' })
  }

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="brand">Support &amp; Community Hub</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)]">
            Help Desk, Notifications &amp; Campus Reviews
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Raise delivery or billing queries, read campus announcements, and share meal feedback.
          </p>
        </div>
        <GlassCard className="flex items-center gap-3 px-4 py-3">
          <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
          <div>
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {ratingStats.average} / 5.0 Rating
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {ratingStats.approvedCount} verified campus reviews
            </p>
          </div>
        </GlassCard>
      </div>

      {activeAnnouncements.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
            <Megaphone className="h-4 w-4 text-orange-500" />
            Live Campus Announcements
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {activeAnnouncements.map((ann) => (
              <GlassCard key={ann.id} className="space-y-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="warning">{ann.badge}</Badge>
                  <span className="text-xs text-[var(--text-muted)]">
                    {ann.targetBuilding}
                  </span>
                </div>
                <p className="font-semibold text-[var(--text-primary)]">{ann.title}</p>
                <p className="text-xs text-[var(--text-secondary)]">{ann.message}</p>
              </GlassCard>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Headphones className="h-5 w-5 text-violet-500" />
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Raise a Support Query
            </h2>
          </div>

          {ticketNotice && (
            <div
              role="status"
              className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                ticketNotice.type === 'ok'
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                  : 'border-rose-400/40 bg-rose-500/15 text-rose-700 dark:text-rose-200'
              }`}
            >
              {ticketNotice.text}
            </div>
          )}

          <form onSubmit={handleCreateTicket} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <GlassInput
                aria-label="Support Customer Name"
                placeholder="Your Full Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
              <GlassInput
                aria-label="Support Contact"
                placeholder="Phone or Corporate Email"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                aria-label="Support Category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportTicketCategory)}
                className="glass-input h-10 rounded-xl px-3 text-sm text-[var(--text-primary)]"
              >
                {TICKET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                aria-label="Related Order (Optional)"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="glass-input h-10 rounded-xl px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="">General Query (No specific order)</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} · {o.status}
                  </option>
                ))}
              </select>
            </div>

            <GlassInput
              aria-label="Ticket Subject"
              placeholder="Subject (e.g. Cutlery missing from bowl)"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />

            <textarea
              aria-label="Ticket Message"
              rows={3}
              placeholder="Describe how our desk can help..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="glass-input w-full rounded-xl p-3 text-sm text-[var(--text-primary)]"
            />

            <Button type="submit" variant="primary" size="sm">
              <MessageSquarePlus className="h-4 w-4" />
              Submit Support Ticket
            </Button>
          </form>

          <div className="space-y-2 border-t border-[var(--border-glass)] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Recent Tickets ({supportTickets.length})
            </h3>
            {supportTickets.slice(0, 4).map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {t.ticketNumber} · {t.subject}
                  </span>
                  <Badge
                    variant={
                      t.status === 'Resolved'
                        ? 'success'
                        : t.status === 'In Progress'
                          ? 'info'
                          : 'warning'
                    }
                  >
                    {t.status}
                  </Badge>
                </div>
                {t.adminNote && (
                  <p className="mt-1 text-[var(--text-secondary)]">
                    Desk Note: {t.adminNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        </GlassCard>

        <div className="space-y-6">
          <GlassCard className="space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--text-primary)]">
                <Bell className="h-5 w-5 text-orange-500" />
                In-App Notification Center
              </h2>
              <Button size="sm" variant="glass" onClick={markAllNotificationsRead}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark all read
              </Button>
            </div>
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {notifications.slice(0, 8).map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-xs ${
                    n.isRead
                      ? 'border-[var(--border-glass)] bg-[var(--bg-subtle)] opacity-80'
                      : 'border-violet-400/40 bg-violet-500/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="info">
                        {n.channel === 'in_app'
                          ? 'In-App'
                          : n.channel === 'whatsapp'
                            ? 'WhatsApp'
                            : 'Email'}
                      </Badge>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {n.title}
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--text-secondary)]">{n.message}</p>
                  </div>
                  {!n.isRead && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => markNotificationRead(n.id)}
                    >
                      Mark read
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="space-y-4 p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Share a Meal Review
            </h2>

            {revNotice && (
              <div
                role="status"
                className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                  revNotice.type === 'ok'
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                    : 'border-rose-400/40 bg-rose-500/15 text-rose-700 dark:text-rose-200'
                }`}
              >
                {revNotice.text}
              </div>
            )}

            <form onSubmit={handleSubmitReview} className="grid gap-3 sm:grid-cols-2">
              <GlassInput
                aria-label="Reviewer Name"
                placeholder="Your Name"
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
              />
              <GlassInput
                aria-label="Reviewer Tower"
                placeholder="Company & Tower"
                value={revCompany}
                onChange={(e) => setRevCompany(e.target.value)}
              />
              <GlassInput
                aria-label="Reviewed Dish"
                placeholder="Dish Ordered"
                value={revItem}
                onChange={(e) => setRevItem(e.target.value)}
              />
              <select
                aria-label="Review Rating"
                value={revRating}
                onChange={(e) => setRevRating(e.target.value)}
                className="glass-input h-10 rounded-xl px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="5">5 Stars — Exceptional</option>
                <option value="4">4 Stars — Great</option>
                <option value="3">3 Stars — Good</option>
                <option value="2">2 Stars — Fair</option>
                <option value="1">1 Star — Needs Work</option>
              </select>
              <textarea
                aria-label="Review Comment"
                rows={2}
                placeholder="How was the freshness and floor delivery?"
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                className="glass-input rounded-xl p-3 text-sm text-[var(--text-primary)] sm:col-span-2"
              />
              <Button type="submit" size="sm" variant="primary" className="sm:col-span-2">
                Publish Review
              </Button>
            </form>
          </GlassCard>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Verified Campus Reviews ({approvedReviews.length})
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {approvedReviews.slice(0, 6).map((rev) => (
            <GlassCard key={rev.id} className="space-y-2 p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-[var(--text-primary)]">
                  {rev.customerName}
                </span>
                <Badge variant="brand">{rev.rating} ★</Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {rev.companyAndTower} · {rev.orderedItem}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">“{rev.comment}”</p>
            </GlassCard>
          ))}
        </div>
      </section>
    </PageTransition>
  )
}
