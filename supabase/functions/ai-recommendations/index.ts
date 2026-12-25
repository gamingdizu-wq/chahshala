// Optional Supabase Edge Function for AI-assisted food recommendations.
// Server-side only: keeps any external AI API key in Deno environment secrets.

interface RecommendationRequest {
  buildingName?: string
  mealPeriod?: 'breakfast' | 'lunch' | 'evening' | 'dinner'
  favouriteIds?: string[]
  recentProductIds?: string[]
}

export async function handleRecommendationRequest(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const body = (await req.json().catch(() => ({}))) as RecommendationRequest
  const mealPeriod = body.mealPeriod ?? 'lunch'

  return new Response(
    JSON.stringify({
      source: 'server-rules',
      mealPeriod,
      buildingName: body.buildingName ?? null,
      note: 'Deploy with SUPABASE_URL, SUPABASE_ANON_KEY, and optional AI_API_KEY secret for LLM re-ranking.',
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    },
  )
}
