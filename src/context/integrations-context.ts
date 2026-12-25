import { createContext, useContext } from 'react'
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

export interface IntegrationsContextValue {
  paymentTransactions: PaymentTransaction[]
  whatsappTemplates: WhatsappTemplate[]
  notifications: NotificationLog[]
  unreadNotificationsCount: number
  supportTickets: SupportTicket[]
  reviews: ManagedReview[]
  announcements: CampusAnnouncement[]
  recordRazorpayPayment: (params: {
    orderId: string
    amount: number
    razorpayOrderId?: string
    razorpayPaymentId?: string
    signatureVerified?: boolean
  }) => PaymentTransaction
  dispatchNotification: (params: {
    orderId?: string
    channel: NotificationChannel
    recipient: string
    title: string
    message: string
  }) => NotificationLog
  sendWhatsappTemplateMessage: (params: {
    templateId: string
    toPhone: string
    orderId?: string
    variables: Record<string, string | number>
  }) => { ok: boolean; error?: string; log?: NotificationLog }
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  createSupportTicket: (params: {
    customerName: string
    contact: string
    orderId?: string
    category: SupportTicketCategory
    subject: string
    message: string
  }) => { ok: boolean; error?: string; ticket?: SupportTicket }
  updateSupportTicketStatus: (
    id: string,
    status: SupportTicketStatus,
    adminNote?: string,
  ) => void
  submitCustomerReview: (params: {
    customerName: string
    companyAndTower: string
    rating: number
    comment: string
    orderedItem: string
  }) => { ok: boolean; error?: string; review?: ManagedReview }
  toggleReviewApproval: (id: string) => void
  createAnnouncement: (params: {
    title: string
    message: string
    badge: string
    targetBuilding: string
  }) => { ok: boolean; error?: string; announcement?: CampusAnnouncement }
  updateAnnouncement: (
    id: string,
    params: {
      title: string
      message: string
      badge: string
      targetBuilding: string
    },
  ) => { ok: boolean; error?: string; announcement?: CampusAnnouncement }
  deleteAnnouncement: (id: string) => void
  toggleAnnouncement: (id: string) => void
}

export const IntegrationsContext = createContext<IntegrationsContextValue | undefined>(
  undefined,
)

export function useIntegrations(): IntegrationsContextValue {
  const ctx = useContext(IntegrationsContext)
  if (!ctx) {
    throw new Error('useIntegrations must be used within an IntegrationsProvider')
  }
  return ctx
}
