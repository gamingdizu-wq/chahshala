import type { ManagedReview, SupportTicketCategory } from '@/types/integrations'

export function renderWhatsappTemplate(
  templateBody: string,
  variables: Record<string, string | number>,
): string {
  return templateBody.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const val = variables[key]
    return val !== undefined ? String(val) : `{{${key}}}`
  })
}

export function validateSupportTicketInput(params: {
  customerName: string
  contact: string
  subject: string
  message: string
  category: SupportTicketCategory
}): { ok: boolean; error?: string } {
  if (!params.customerName.trim()) {
    return { ok: false, error: 'Your name is required.' }
  }
  if (!params.contact.trim()) {
    return { ok: false, error: 'Phone number or corporate email is required.' }
  }
  if (!params.subject.trim() || params.subject.trim().length < 4) {
    return { ok: false, error: 'Please provide a short subject (4+ characters).' }
  }
  if (!params.message.trim() || params.message.trim().length < 8) {
    return { ok: false, error: 'Please describe your issue in 8+ characters.' }
  }
  return { ok: true }
}

export function computeAverageRating(reviews: ManagedReview[]): {
  average: number
  approvedCount: number
} {
  const approved = reviews.filter((r) => r.isApproved)
  if (approved.length === 0) {
    return { average: 0, approvedCount: 0 }
  }
  const sum = approved.reduce((acc, r) => acc + r.rating, 0)
  return {
    average: Number((sum / approved.length).toFixed(1)),
    approvedCount: approved.length,
  }
}

export function createDemoRazorpayIds(orderId: string) {
  const suffix = orderId.replace(/[^A-Za-z0-9]/g, '').slice(-6) || '1001'
  return {
    razorpayOrderId: `order_demo_${suffix}`,
    razorpayPaymentId: `pay_demo_${suffix}`,
  }
}
