import { useMemo, useState } from 'react'
import { Building2, Search, Users } from 'lucide-react'
import { useOrdering } from '@/context/ordering-context'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'

interface AggregatedCustomer {
  phone: string
  name: string
  company: string
  building: string
  orderCount: number
  totalSpend: number
  lastOrderAt: string
}

export function AdminCustomersTab() {
  const { orders } = useOrdering()
  const [search, setSearch] = useState('')

  const customers = useMemo(() => {
    const map = new Map<string, AggregatedCustomer>()
    for (const ord of orders) {
      const key = ord.address.phoneNumber || ord.address.customerName
      const existing = map.get(key)
      if (!existing) {
        map.set(key, {
          phone: ord.address.phoneNumber,
          name: ord.address.customerName,
          company: ord.address.companyName,
          building: ord.address.buildingName,
          orderCount: 1,
          totalSpend: ord.status === 'Cancelled' || ord.status === 'Rejected' ? 0 : ord.totalAmount,
          lastOrderAt: ord.createdAt,
        })
      } else {
        existing.orderCount += 1
        if (ord.status !== 'Cancelled' && ord.status !== 'Rejected') {
          existing.totalSpend = Math.round((existing.totalSpend + ord.totalAmount) * 100) / 100
        }
        if (ord.createdAt > existing.lastOrderAt) {
          existing.lastOrderAt = ord.createdAt
        }
      }
    }

    const q = search.trim().toLowerCase()
    const list = Array.from(map.values()).sort((a, b) => b.totalSpend - a.totalSpend)
    if (!q) return list
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.building.toLowerCase().includes(q),
    )
  }, [orders, search])

  return (
    <div className="space-y-5">
      <GlassCard className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <Users className="h-5 w-5 text-violet-400" />
            Corporate Customer Directory
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Aggregated automatically from customer orders across all office buildings.
          </p>
        </div>
        <div className="w-64">
          <GlassInput
            placeholder="Search name, phone, company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
      </GlassCard>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {customers.map((cust) => (
          <GlassCard key={cust.phone} className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-base font-bold">{cust.name}</p>
                <p className="text-xs text-[var(--text-muted)]">{cust.company}</p>
              </div>
              <Badge variant={cust.totalSpend >= 800 ? 'accent' : 'brand'}>
                {cust.totalSpend >= 800 ? 'Gold Tier' : 'Silver Tier'}
              </Badge>
            </div>
            <div className="text-xs text-[var(--text-secondary)] space-y-1">
              <p className="font-mono">{cust.phone}</p>
              <p className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-orange-400" />
                {cust.building}
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--border-glass)] pt-3 text-xs">
              <span>{cust.orderCount} orders</span>
              <span className="font-mono text-sm font-bold text-orange-400">
                {formatCurrency(cust.totalSpend)}
              </span>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  )
}
