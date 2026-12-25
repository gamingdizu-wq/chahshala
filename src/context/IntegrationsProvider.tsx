import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CUSTOMER_REVIEWS } from '@/data/catalog'
import {
  IntegrationsContext,
  type IntegrationsContextValue,
} from '@/context/integrations-context'
import {
  createDemoRazorpayIds,
  renderWhatsappTemplate,
  validateSupportTicketInput,
} from '@/lib/integrations'
import { roundCurrency } from '@/lib/pricing'
import type {
  CampusAnnouncement,
  ManagedReview,
  NotificationChannel,
  NotificationLog,
  PaymentTransaction,
  SupportTicket,
  SupportTicketCategory,
  SupportTicketStatus,
  WhatsappTemplate,
} from '@/types/integrations'

const STORAGE_KEY = 'aetherbite-integrations-v1'

interface StoredIntegrationsState {
  paymentTransactions: PaymentTransaction[]
  whatsappTemplates: WhatsappTemplate[]
  notifications: NotificationLog[]
  supportTickets: SupportTicket[]
  reviews: ManagedReview[]
  announcements: CampusAnnouncement[]
}

const INITIAL_TEMPLATES: WhatsappTemplate[] = [
  {
    id: 'wa-order-confirm',
    name: 'order_confirmed_office',
    category: 'Transactional',
    body: 'Hi {{customer}}, your Chahshala order {{orderId}} (INR {{amount}}) for {{building}} is confirmed! Estimated prep & transit: {{eta}} mins.',
    language: 'en',
    isActive: true,
  },
  {
    id: 'wa-out-delivery',
    name: 'runner_out_for_floor',
    category: 'Delivery',
    body: 'Order {{orderId}} is on its way to {{building}}! Keep your desk/reception ready — arriving in ~{{eta}} mins.',
    language: 'en',
    isActive: true,
  },
  {
    id: 'wa-delivered',
    name: 'order_delivered_feedback',
    category: 'Delivery',
    body: 'Delivered! Enjoy your meal from {{orderId}}. Earn 2x points on your next corporate combo.',
    language: 'en',
    isActive: true,
  },
]

const INITIAL_PAYMENTS: PaymentTransaction[] = [
  {
    id: 'paytx-1001',
    orderId: 'AB-2026-410921',
    razorpayOrderId: 'order_demo_410921',
    razorpayPaymentId: 'pay_demo_410921',
    signatureVerified: true,
    amount: 468,
    currency: 'INR',
    status: 'Verified',
    mode: 'demo-sandbox',
    createdAt: '2026-12-05T12:15:00.000Z',
  },
]

const INITIAL_NOTIFICATIONS: NotificationLog[] = [
  {
    id: 'notif-101',
    orderId: 'AB-2026-410921',
    channel: 'in_app',
    recipient: 'Campus Diner',
    title: 'Order AB-2026-410921 Confirmed',
    message: 'Kitchen accepted your lunch bowl order for Cyber Park Tower A.',
    status: 'Delivered',
    isRead: false,
    createdAt: '2026-12-05T12:16:00.000Z',
  },
  {
    id: 'notif-102',
    orderId: 'AB-2026-410921',
    channel: 'email',
    recipient: 'billing@orioncloud.in',
    title: 'GST Tax Invoice INV-2026-0001 Ready',
    message: 'Your corporate meal GST receipt has been emailed to your billing desk.',
    status: 'Sent',
    isRead: true,
    createdAt: '2026-12-05T13:45:00.000Z',
  },
]

const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: 'tkt-101',
    ticketNumber: 'TKT-2026-001',
    customerName: 'Sneha Rao',
    contact: '+91 98451 77210',
    orderId: 'AB-2026-410921',
    category: 'Billing / GST',
    subject: 'Need GSTIN added on team lunch receipt',
    message: 'Please attach company GSTIN 27AABCO4421R1Z9 for yesterday team order.',
    status: 'In Progress',
    adminNote: 'Corporate GST invoice queued in Finance tab.',
    createdAt: '2026-12-05T14:10:00.000Z',
    updatedAt: '2026-12-05T14:25:00.000Z',
  },
]

const INITIAL_REVIEWS: ManagedReview[] = CUSTOMER_REVIEWS.map((r) => ({
  ...r,
  isApproved: true,
}))

const INITIAL_ANNOUNCEMENTS: CampusAnnouncement[] = [
  {
    id: 'ann-101',
    title: 'Winter Espresso & Protein Bowl Festival',
    message:
      'Use code GLASS20 on orders above ₹499 for 20% off across all business park towers today.',
    badge: 'Live Campus Offer',
    targetBuilding: 'All Buildings',
    isActive: true,
    createdAt: '2026-12-05T08:00:00.000Z',
  },
]

function loadStoredState(): StoredIntegrationsState {
  const defaults: StoredIntegrationsState = {
    paymentTransactions: INITIAL_PAYMENTS,
    whatsappTemplates: INITIAL_TEMPLATES,
    notifications: INITIAL_NOTIFICATIONS,
    supportTickets: INITIAL_TICKETS,
    reviews: INITIAL_REVIEWS,
    announcements: INITIAL_ANNOUNCEMENTS,
  }
  if (typeof window === 'undefined') {
    return defaults
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<StoredIntegrationsState>
    return {
      paymentTransactions: Array.isArray(parsed.paymentTransactions)
        ? parsed.paymentTransactions
        : INITIAL_PAYMENTS,
      whatsappTemplates: Array.isArray(parsed.whatsappTemplates)
        ? parsed.whatsappTemplates
        : INITIAL_TEMPLATES,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : INITIAL_NOTIFICATIONS,
      supportTickets: Array.isArray(parsed.supportTickets)
        ? parsed.supportTickets
        : INITIAL_TICKETS,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : INITIAL_REVIEWS,
      announcements: Array.isArray(parsed.announcements)
        ? parsed.announcements
        : INITIAL_ANNOUNCEMENTS,
    }
  } catch {
    return defaults
  }
}

export function IntegrationsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredIntegrationsState>(loadStoredState)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota issues in demo mode
    }
  }, [state])

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.isRead).length,
    [state.notifications],
  )

  const dispatchNotification = useCallback(
    (params: {
      orderId?: string
      channel: NotificationChannel
      recipient: string
      title: string
      message: string
    }) => {
      const log: NotificationLog = {
        id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        orderId: params.orderId,
        channel: params.channel,
        recipient: params.recipient.trim() || 'Campus Diner',
        title: params.title.trim(),
        message: params.message.trim(),
        status: 'Sent',
        isRead: params.channel !== 'in_app',
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({
        ...prev,
        notifications: [log, ...prev.notifications],
      }))
      return log
    },
    [],
  )

  const recordRazorpayPayment = useCallback(
    (params: {
      orderId: string
      amount: number
      razorpayOrderId?: string
      razorpayPaymentId?: string
      signatureVerified?: boolean
    }) => {
      const demoIds = createDemoRazorpayIds(params.orderId)
      const verified = params.signatureVerified ?? true
      const tx: PaymentTransaction = {
        id: `paytx-${Date.now()}`,
        orderId: params.orderId,
        razorpayOrderId: params.razorpayOrderId || demoIds.razorpayOrderId,
        razorpayPaymentId: params.razorpayPaymentId || demoIds.razorpayPaymentId,
        signatureVerified: verified,
        amount: roundCurrency(params.amount),
        currency: 'INR',
        status: verified ? 'Verified' : 'Failed',
        mode: 'demo-sandbox',
        createdAt: new Date().toISOString(),
      }
      const inAppLog: NotificationLog = {
        id: `notif-${Date.now()}-pay`,
        orderId: params.orderId,
        channel: 'in_app',
        recipient: 'Customer Checkout',
        title: verified
          ? `Payment Verified for ${params.orderId}`
          : `Payment Verification Pending for ${params.orderId}`,
        message: `Razorpay ref ${tx.razorpayPaymentId} (${tx.status}) for ₹${tx.amount}.`,
        status: 'Delivered',
        isRead: false,
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({
        ...prev,
        paymentTransactions: [tx, ...prev.paymentTransactions],
        notifications: [inAppLog, ...prev.notifications],
      }))
      return tx
    },
    [],
  )

  const sendWhatsappTemplateMessage = useCallback(
    (params: {
      templateId: string
      toPhone: string
      orderId?: string
      variables: Record<string, string | number>
    }) => {
      const tpl = state.whatsappTemplates.find((t) => t.id === params.templateId)
      if (!tpl) {
        return { ok: false, error: 'WhatsApp template not found.' }
      }
      if (!params.toPhone.trim()) {
        return { ok: false, error: 'Recipient phone number is required.' }
      }
      const rendered = renderWhatsappTemplate(tpl.body, params.variables)
      const log: NotificationLog = {
        id: `wa-${Date.now()}`,
        orderId: params.orderId,
        channel: 'whatsapp',
        recipient: params.toPhone.trim(),
        title: `WhatsApp: ${tpl.name}`,
        message: rendered,
        status: 'Sent',
        isRead: true,
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({
        ...prev,
        notifications: [log, ...prev.notifications],
      }))
      return { ok: true, log }
    },
    [state.whatsappTemplates],
  )

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n,
      ),
    }))
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }))
  }, [])

  const createSupportTicket = useCallback(
    (params: {
      customerName: string
      contact: string
      orderId?: string
      category: SupportTicketCategory
      subject: string
      message: string
    }) => {
      const check = validateSupportTicketInput(params)
      if (!check.ok) {
        return { ok: false, error: check.error }
      }
      const now = new Date().toISOString()
      let created: SupportTicket | undefined
      setState((prev) => {
        const seq = String(prev.supportTickets.length + 1).padStart(3, '0')
        created = {
          id: `tkt-${Date.now()}`,
          ticketNumber: `TKT-2026-${seq}`,
          customerName: params.customerName.trim(),
          contact: params.contact.trim(),
          orderId: params.orderId?.trim() || undefined,
          category: params.category,
          subject: params.subject.trim(),
          message: params.message.trim(),
          status: 'Open',
          createdAt: now,
          updatedAt: now,
        }
        return {
          ...prev,
          supportTickets: [created, ...prev.supportTickets],
        }
      })
      return { ok: true, ticket: created }
    },
    [],
  )

  const updateSupportTicketStatus = useCallback(
    (id: string, status: SupportTicketStatus, adminNote?: string) => {
      const now = new Date().toISOString()
      setState((prev) => ({
        ...prev,
        supportTickets: prev.supportTickets.map((t) =>
          t.id === id
            ? {
                ...t,
                status,
                adminNote: adminNote?.trim() || t.adminNote,
                updatedAt: now,
              }
            : t,
        ),
      }))
    },
    [],
  )

  const submitCustomerReview = useCallback(
    (params: {
      customerName: string
      companyAndTower: string
      rating: number
      comment: string
      orderedItem: string
    }) => {
      if (!params.customerName.trim() || !params.comment.trim()) {
        return { ok: false, error: 'Name and review comment are required.' }
      }
      const review: ManagedReview = {
        id: `rev-${Date.now()}`,
        customerName: params.customerName.trim(),
        companyAndTower: params.companyAndTower.trim() || 'Campus Office Diner',
        rating: Math.max(1, Math.min(5, Math.round(params.rating))),
        comment: params.comment.trim(),
        orderedItem: params.orderedItem.trim() || 'Chef Special',
        dateLabel: 'Just now',
        isApproved: true,
      }
      setState((prev) => ({
        ...prev,
        reviews: [review, ...prev.reviews],
      }))
      return { ok: true, review }
    },
    [],
  )

  const toggleReviewApproval = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) =>
        r.id === id ? { ...r, isApproved: !r.isApproved } : r,
      ),
    }))
  }, [])

  const createAnnouncement = useCallback(
    (params: {
      title: string
      message: string
      badge: string
      targetBuilding: string
    }) => {
      if (!params.title.trim() || !params.message.trim()) {
        return { ok: false, error: 'Announcement title and message are required.' }
      }
      const announcement: CampusAnnouncement = {
        id: `ann-${Date.now()}`,
        title: params.title.trim(),
        message: params.message.trim(),
        badge: params.badge.trim() || 'Campus Update',
        targetBuilding: params.targetBuilding.trim() || 'All Buildings',
        isActive: true,
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({
        ...prev,
        announcements: [announcement, ...prev.announcements],
      }))
      return { ok: true, announcement }
    },
    [],
  )

  const updateAnnouncement = useCallback(
    (
      id: string,
      params: {
        title: string
        message: string
        badge: string
        targetBuilding: string
      },
    ) => {
      if (!params.title.trim() || !params.message.trim()) {
        return { ok: false, error: 'Announcement title and message are required.' }
      }
      let updatedItem: CampusAnnouncement | undefined
      setState((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) => {
          if (a.id !== id) return a
          updatedItem = {
            ...a,
            title: params.title.trim(),
            message: params.message.trim(),
            badge: params.badge.trim() || 'Campus Update',
            targetBuilding: params.targetBuilding.trim() || 'All Buildings',
          }
          return updatedItem
        }),
      }))
      return { ok: true, announcement: updatedItem }
    },
    [],
  )

  const deleteAnnouncement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }))
  }, [])

  const toggleAnnouncement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === id ? { ...a, isActive: !a.isActive } : a,
      ),
    }))
  }, [])

  const value = useMemo<IntegrationsContextValue>(
    () => ({
      paymentTransactions: state.paymentTransactions,
      whatsappTemplates: state.whatsappTemplates,
      notifications: state.notifications,
      unreadNotificationsCount,
      supportTickets: state.supportTickets,
      reviews: state.reviews,
      announcements: state.announcements,
      recordRazorpayPayment,
      dispatchNotification,
      sendWhatsappTemplateMessage,
      markNotificationRead,
      markAllNotificationsRead,
      createSupportTicket,
      updateSupportTicketStatus,
      submitCustomerReview,
      toggleReviewApproval,
      createAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      toggleAnnouncement,
    }),
    [
      state,
      unreadNotificationsCount,
      recordRazorpayPayment,
      dispatchNotification,
      sendWhatsappTemplateMessage,
      markNotificationRead,
      markAllNotificationsRead,
      createSupportTicket,
      updateSupportTicketStatus,
      submitCustomerReview,
      toggleReviewApproval,
      createAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      toggleAnnouncement,
    ],
  )

  return (
    <IntegrationsContext.Provider value={value}>
      {children}
    </IntegrationsContext.Provider>
  )
}
