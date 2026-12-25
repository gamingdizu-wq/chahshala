import { useState, type FormEvent } from 'react'
import {
  BellRing,
  CreditCard,
  Headphones,
  Megaphone,
  MessageCircle,
  Pencil,
  Send,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react'
import { useIntegrations } from '@/context/integrations-context'
import { useOrdering } from '@/context/ordering-context'
import { formatCurrency } from '@/lib/utils'
import type { NotificationChannel, SupportTicketStatus } from '@/types/integrations'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'

type IntegrationsSubTab = 'payments' | 'messaging' | 'support' | 'community'

export function AdminIntegrationsTab() {
  const { orders, buildings } = useOrdering()
  const {
    paymentTransactions,
    whatsappTemplates,
    notifications,
    supportTickets,
    reviews,
    announcements,
    recordRazorpayPayment,
    sendWhatsappTemplateMessage,
    dispatchNotification,
    updateSupportTicketStatus,
    toggleReviewApproval,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    toggleAnnouncement,
  } = useIntegrations()

  const [subTab, setSubTab] = useState<IntegrationsSubTab>('payments')
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  )

  // Razorpay simulator state
  const [simOrderId, setSimOrderId] = useState(() => orders[0]?.id ?? 'AB-2026-410921')
  const [simAmount, setSimAmount] = useState('450')

  // WhatsApp & Notifications state
  const [waTemplateId, setWaTemplateId] = useState(
    () => whatsappTemplates[0]?.id ?? 'wa-order-confirm',
  )
  const [waPhone, setWaPhone] = useState('+91 98201 44110')
  const [waCustomer, setWaCustomer] = useState('Aarav')
  const [notifChannel, setNotifChannel] = useState<NotificationChannel>('email')
  const [notifRecipient, setNotifRecipient] = useState('campus-team@aetherbite.in')
  const [notifTitle, setNotifTitle] = useState('')
  const [notifBody, setNotifBody] = useState('')

  // Support note
  const [ticketNoteDrafts, setTicketNoteDrafts] = useState<Record<string, string>>({})

  // Announcement state
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<string | null>(null)
  const [annTitle, setAnnTitle] = useState('')
  const [annMessage, setAnnMessage] = useState('')
  const [annBadge, setAnnBadge] = useState('Chef Notice')
  const [annBuilding, setAnnBuilding] = useState('All Buildings')

  const handleSimulateVerify = (e: FormEvent) => {
    e.preventDefault()
    const tx = recordRazorpayPayment({
      orderId: simOrderId || 'AB-TEST-101',
      amount: Number(simAmount) || 299,
      signatureVerified: true,
    })
    setFeedback({
      type: 'ok',
      text: `Payment ${tx.razorpayPaymentId} verified cleanly (${tx.mode}).`,
    })
  }

  const handleSendWhatsapp = (e: FormEvent) => {
    e.preventDefault()
    const res = sendWhatsappTemplateMessage({
      templateId: waTemplateId,
      toPhone: waPhone,
      orderId: orders[0]?.id,
      variables: {
        customer: waCustomer || 'Guest',
        orderId: orders[0]?.id ?? 'AB-2026-1001',
        building: buildings[0]?.name ?? 'Cyber Park Tower A',
        amount: orders[0]?.totalAmount ?? 420,
        eta: 15,
      },
    })
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error ?? 'Failed to dispatch WhatsApp.' })
      return
    }
    setFeedback({
      type: 'ok',
      text: `WhatsApp template queued for ${waPhone}.`,
    })
  }

  const handleDispatchNotification = (e: FormEvent) => {
    e.preventDefault()
    if (!notifTitle.trim() || !notifBody.trim()) {
      setFeedback({ type: 'err', text: 'Notification title and message are required.' })
      return
    }
    const log = dispatchNotification({
      channel: notifChannel,
      recipient: notifRecipient,
      title: notifTitle,
      message: notifBody,
    })
    setNotifTitle('')
    setNotifBody('')
    setFeedback({
      type: 'ok',
      text: `${log.channel.toUpperCase()} notification dispatched to ${log.recipient}.`,
    })
  }

  const handleCreateAnnouncement = (e: FormEvent) => {
    e.preventDefault()
    if (editingAnnouncementId) {
      const res = updateAnnouncement(editingAnnouncementId, {
        title: annTitle,
        message: annMessage,
        badge: annBadge,
        targetBuilding: annBuilding,
      })
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error ?? 'Could not update announcement.' })
        return
      }
      setEditingAnnouncementId(null)
      setAnnTitle('')
      setAnnMessage('')
      setAnnBadge('Chef Notice')
      setAnnBuilding('All Buildings')
      setFeedback({ type: 'ok', text: `Announcement "${res.announcement?.title}" updated.` })
      return
    }

    const res = createAnnouncement({
      title: annTitle,
      message: annMessage,
      badge: annBadge,
      targetBuilding: annBuilding,
    })
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error ?? 'Could not create announcement.' })
      return
    }
    setAnnTitle('')
    setAnnMessage('')
    setFeedback({ type: 'ok', text: `Announcement "${res.announcement?.title}" published.` })
  }

  const handleStartEditAnnouncement = (ann: (typeof announcements)[number]) => {
    setEditingAnnouncementId(ann.id)
    setAnnTitle(ann.title)
    setAnnMessage(ann.message)
    setAnnBadge(ann.badge)
    setAnnBuilding(ann.targetBuilding)
    setFeedback(null)
  }

  const handleCancelEditAnnouncement = () => {
    setEditingAnnouncementId(null)
    setAnnTitle('')
    setAnnMessage('')
    setAnnBadge('Chef Notice')
    setAnnBuilding('All Buildings')
  }

  const handleDeleteAnnouncement = (id: string, title: string) => {
    deleteAnnouncement(id)
    if (editingAnnouncementId === id) {
      handleCancelEditAnnouncement()
    }
    setFeedback({ type: 'ok', text: `Announcement "${title}" deleted.` })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-950 dark:text-white">
            Integrations, Messaging &amp; Customer Support
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Razorpay server verification logs, WhatsApp Business templates, notification dispatches, tickets, and reviews.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'payments', label: 'Razorpay & Payments', icon: CreditCard },
              { id: 'messaging', label: 'WhatsApp & Alerts', icon: MessageCircle },
              { id: 'support', label: 'Support Tickets', icon: Headphones },
              { id: 'community', label: 'Reviews & Notices', icon: Megaphone },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const active = subTab === tab.id
            return (
              <Button
                key={tab.id}
                size="sm"
                variant={active ? 'primary' : 'glass'}
                onClick={() => {
                  setSubTab(tab.id)
                  setFeedback(null)
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </Button>
            )
          })}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-700 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {subTab === 'payments' && (
        <div className="space-y-6">
          <GlassCard className="flex flex-wrap items-center justify-between gap-4 border-emerald-400/30 bg-emerald-500/10 p-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-500" />
              <div>
                <p className="text-sm font-semibold text-slate-950 dark:text-white">
                  Razorpay Signature Verification Edge Function Ready
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  HMAC-SHA256 verification runs exclusively in <code>supabase/functions/razorpay-verify</code> using server-side <code>RAZORPAY_KEY_SECRET</code>.
                </p>
              </div>
            </div>
            <Badge variant="success">Zero Frontend Secrets</Badge>
          </GlassCard>

          <GlassCard className="space-y-3 p-5">
            <h3 className="text-base font-semibold text-slate-950 dark:text-white">
              Verify Sandbox Payment Entry
            </h3>
            <form onSubmit={handleSimulateVerify} className="grid gap-3 sm:grid-cols-3">
              <GlassInput
                aria-label="Verify Order ID"
                placeholder="Order ID"
                value={simOrderId}
                onChange={(e) => setSimOrderId(e.target.value)}
              />
              <GlassInput
                aria-label="Verify Payment Amount"
                type="number"
                min="1"
                step="any"
                placeholder="Amount"
                value={simAmount}
                onChange={(e) => setSimAmount(e.target.value)}
              />
              <Button type="submit" size="sm">
                <ShieldCheck className="h-3.5 w-3.5" />
                Record Verified Transaction
              </Button>
            </form>
          </GlassCard>

          <GlassCard className="overflow-x-auto p-5">
            <h3 className="mb-3 text-base font-semibold text-slate-950 dark:text-white">
              Payment Transaction Logs ({paymentTransactions.length})
            </h3>
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/15 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Order ID</th>
                  <th className="py-2 pr-3">Razorpay Payment ID</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {paymentTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 pr-3 font-mono text-xs font-semibold">
                      {tx.orderId}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs">{tx.razorpayPaymentId}</td>
                    <td className="py-2.5 pr-3 font-semibold">{formatCurrency(tx.amount)}</td>
                    <td className="py-2.5 pr-3 text-xs">{tx.mode}</td>
                    <td className="py-2.5">
                      <Badge variant={tx.signatureVerified ? 'success' : 'danger'}>
                        {tx.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </div>
      )}

      {subTab === 'messaging' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <GlassCard className="space-y-3 p-5">
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                WhatsApp Cloud API Template Dispatch
              </h3>
              <form onSubmit={handleSendWhatsapp} className="space-y-3">
                <select
                  aria-label="WhatsApp Template"
                  value={waTemplateId}
                  onChange={(e) => setWaTemplateId(e.target.value)}
                  className="glass-input h-10 w-full rounded-xl px-3 text-sm text-slate-900 dark:text-white"
                >
                  {whatsappTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name} ({tpl.category})
                    </option>
                  ))}
                </select>
                <div className="grid gap-3 sm:grid-cols-2">
                  <GlassInput
                    aria-label="WhatsApp Recipient Phone"
                    placeholder="+91 98..."
                    value={waPhone}
                    onChange={(e) => setWaPhone(e.target.value)}
                  />
                  <GlassInput
                    aria-label="WhatsApp Customer Name"
                    placeholder="Customer Name"
                    value={waCustomer}
                    onChange={(e) => setWaCustomer(e.target.value)}
                  />
                </div>
                <Button type="submit" size="sm">
                  <Send className="h-3.5 w-3.5" />
                  Send WhatsApp Template
                </Button>
              </form>
            </GlassCard>

            <GlassCard className="space-y-3 p-5">
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                Email / SMS / In-App Broadcast
              </h3>
              <form onSubmit={handleDispatchNotification} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    aria-label="Notification Channel"
                    value={notifChannel}
                    onChange={(e) =>
                      setNotifChannel(e.target.value as NotificationChannel)
                    }
                    className="glass-input h-10 rounded-xl px-3 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="in_app">In-App Notification</option>
                    <option value="email">Email Log</option>
                    <option value="sms">SMS Alert</option>
                  </select>
                  <GlassInput
                    aria-label="Notification Recipient"
                    placeholder="Recipient phone / email"
                    value={notifRecipient}
                    onChange={(e) => setNotifRecipient(e.target.value)}
                  />
                </div>
                <GlassInput
                  aria-label="Notification Title"
                  placeholder="Alert Title"
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                />
                <GlassInput
                  aria-label="Notification Body"
                  placeholder="Notification Message"
                  value={notifBody}
                  onChange={(e) => setNotifBody(e.target.value)}
                />
                <Button type="submit" size="sm" variant="glass">
                  <BellRing className="h-3.5 w-3.5" />
                  Dispatch Notification
                </Button>
              </form>
            </GlassCard>
          </div>

          <GlassCard className="p-5">
            <h3 className="mb-3 text-base font-semibold text-slate-950 dark:text-white">
              Notification &amp; Template Audit Log ({notifications.length})
            </h3>
            <div className="space-y-2 text-xs">
              {notifications.slice(0, 12).map((n) => (
                <div
                  key={n.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 dark:bg-slate-900/40"
                >
                  <div>
                    <Badge variant="info" className="mr-2">
                      {n.channel}
                    </Badge>
                    <span className="font-semibold text-slate-950 dark:text-white">
                      {n.title}
                    </span>{' '}
                    · <span className="text-slate-600 dark:text-slate-300">{n.message}</span>
                  </div>
                  <Badge variant="success">{n.status}</Badge>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {subTab === 'support' && (
        <div className="space-y-4">
          {supportTickets.map((ticket) => (
            <GlassCard key={ticket.id} className="space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-orange-500">
                      {ticket.ticketNumber}
                    </span>
                    <Badge variant="info">{ticket.category}</Badge>
                    <Badge
                      variant={
                        ticket.status === 'Resolved'
                          ? 'success'
                          : ticket.status === 'In Progress'
                            ? 'info'
                            : 'warning'
                      }
                    >
                      {ticket.status}
                    </Badge>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-950 dark:text-white">
                    {ticket.subject}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {ticket.customerName} ({ticket.contact})
                    {ticket.orderId ? ` · Order ${ticket.orderId}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['Open', 'In Progress', 'Resolved'] as SupportTicketStatus[]).map(
                    (st) => (
                      <Button
                        key={st}
                        size="sm"
                        variant={ticket.status === st ? 'primary' : 'glass'}
                        onClick={() => {
                          updateSupportTicketStatus(
                            ticket.id,
                            st,
                            ticketNoteDrafts[ticket.id],
                          )
                          setFeedback({
                            type: 'ok',
                            text: `Ticket ${ticket.ticketNumber} updated to ${st}.`,
                          })
                        }}
                      >
                        {st}
                      </Button>
                    ),
                  )}
                </div>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200">{ticket.message}</p>

              <GlassInput
                aria-label={`Resolution note for ${ticket.ticketNumber}`}
                placeholder="Add internal or customer resolution note before changing status..."
                value={ticketNoteDrafts[ticket.id] ?? ticket.adminNote ?? ''}
                onChange={(e) =>
                  setTicketNoteDrafts((prev) => ({
                    ...prev,
                    [ticket.id]: e.target.value,
                  }))
                }
              />
            </GlassCard>
          ))}
        </div>
      )}

      {subTab === 'community' && (
        <div className="space-y-6">
          <GlassCard className="space-y-3 p-5">
            <h3 className="text-base font-semibold text-slate-950 dark:text-white">
              Publish Campus Announcement
            </h3>
            <form onSubmit={handleCreateAnnouncement} className="grid gap-3 sm:grid-cols-2">
              <GlassInput
                aria-label="Announcement Title"
                placeholder="Headline (e.g. Monsoon Soup Bar Open)"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
              />
              <GlassInput
                aria-label="Announcement Badge"
                placeholder="Badge (e.g. Chef Notice)"
                value={annBadge}
                onChange={(e) => setAnnBadge(e.target.value)}
              />
              <GlassInput
                aria-label="Announcement Building"
                placeholder="Target Building (e.g. All Buildings)"
                value={annBuilding}
                onChange={(e) => setAnnBuilding(e.target.value)}
              />
              <GlassInput
                aria-label="Announcement Message"
                placeholder="Short announcement details..."
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                <Button type="submit" size="sm">
                  <Megaphone className="h-3.5 w-3.5" />
                  {editingAnnouncementId ? 'Save Changes' : 'Publish Announcement'}
                </Button>
                {editingAnnouncementId && (
                  <Button
                    type="button"
                    size="sm"
                    variant="glass"
                    onClick={handleCancelEditAnnouncement}
                  >
                    Cancel Edit
                  </Button>
                )}
              </div>
            </form>
          </GlassCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <GlassCard className="space-y-3 p-5">
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                Announcements ({announcements.length})
              </h3>
              <div className="space-y-2">
                {announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/10 p-3 text-xs dark:bg-slate-900/40"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-950 dark:text-white">
                        {ann.title}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">{ann.message}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="glass"
                        aria-label={`Edit ${ann.title}`}
                        onClick={() => handleStartEditAnnouncement(ann)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="glass"
                        onClick={() => toggleAnnouncement(ann.id)}
                      >
                        {ann.isActive ? 'Disable' : 'Enable'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`Delete ${ann.title}`}
                        onClick={() => handleDeleteAnnouncement(ann.id, ann.title)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="space-y-3 p-5">
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                Customer Review Moderation ({reviews.length})
              </h3>
              <div className="space-y-2">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/10 p-3 text-xs dark:bg-slate-900/40"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-semibold text-slate-950 dark:text-white">
                          {rev.customerName} ({rev.rating}/5)
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                        {rev.comment}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={rev.isApproved ? 'glass' : 'primary'}
                      onClick={() => toggleReviewApproval(rev.id)}
                    >
                      {rev.isApproved ? 'Hide' : 'Approve'}
                    </Button>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  )
}
