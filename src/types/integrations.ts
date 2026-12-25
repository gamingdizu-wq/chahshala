export type NotificationChannel = 'in_app' | 'email' | 'sms' | 'whatsapp'

export type PaymentVerificationStatus = 'Pending' | 'Verified' | 'Failed' | 'Refunded'

export type SupportTicketCategory =
  | 'Order Delay'
  | 'Missing Item'
  | 'Billing / GST'
  | 'Corporate Catering'
  | 'Other'

export type SupportTicketStatus = 'Open' | 'In Progress' | 'Resolved'

export interface PaymentTransaction {
  id: string
  orderId: string
  razorpayOrderId: string
  razorpayPaymentId: string
  signatureVerified: boolean
  amount: number
  currency: 'INR'
  status: PaymentVerificationStatus
  mode: 'demo-sandbox' | 'edge-verified'
  createdAt: string
}

export interface WhatsappTemplate {
  id: string
  name: string
  category: 'Transactional' | 'Delivery' | 'Retention'
  body: string
  language: string
  isActive: boolean
}

export interface NotificationLog {
  id: string
  orderId?: string
  channel: NotificationChannel
  recipient: string
  title: string
  message: string
  status: 'Queued' | 'Sent' | 'Delivered' | 'Failed'
  isRead: boolean
  createdAt: string
}

export interface SupportTicket {
  id: string
  ticketNumber: string
  customerName: string
  contact: string
  orderId?: string
  category: SupportTicketCategory
  subject: string
  message: string
  status: SupportTicketStatus
  adminNote?: string
  createdAt: string
  updatedAt: string
}

export interface ManagedReview {
  id: string
  customerName: string
  companyAndTower: string
  rating: number
  comment: string
  orderedItem: string
  dateLabel: string
  isApproved: boolean
}

export interface CampusAnnouncement {
  id: string
  title: string
  message: string
  badge: string
  targetBuilding: string
  isActive: boolean
  createdAt: string
}
