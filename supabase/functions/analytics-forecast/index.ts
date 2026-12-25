// Supabase Edge Function: Server-side Forecast & Operational Rollup
// Returns strictly separated historical actuals and moving-average projections.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface OrderInput {
  totalAmount: number
  createdAt: string
  status: string
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = (await req.json()) as { orders?: OrderInput[] }
    const orders = (body.orders ?? []).filter(
      (o) => o.status !== 'Cancelled' && o.status !== 'Rejected',
    )

    const actualRevenueTotal = Number(
      orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0).toFixed(2),
    )
    const activeDays = Math.max(
      1,
      new Set(orders.map((o) => String(o.createdAt).slice(0, 10))).size,
    )
    const avgDailyActual = Number((actualRevenueTotal / activeDays).toFixed(2))
    const projectedNext7Days = Number((avgDailyActual * 7).toFixed(2))

    return new Response(
      JSON.stringify({
        actualRevenueTotal,
        activeDaysObserved: activeDays,
        avgDailyActual,
        projectedNext7Days,
        projectionMethod: 'moving_average_7d_heuristic',
        isForecast: true,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
