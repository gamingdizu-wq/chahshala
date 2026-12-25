// Supabase Edge Function: Razorpay HMAC-SHA256 Signature Verification
// Never place RAZORPAY_KEY_SECRET in frontend client code.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface VerifyPayload {
  orderId: string
  razorpayOrderId: string
  razorpayPaymentId: string
  razorpaySignature: string
}

async function computeHmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = (await req.json()) as Partial<VerifyPayload>
    if (
      !body.orderId ||
      !body.razorpayOrderId ||
      !body.razorpayPaymentId ||
      !body.razorpaySignature
    ) {
      return new Response(
        JSON.stringify({ verified: false, error: 'Missing required payment fields.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const secret = Deno.env.get('RAZORPAY_KEY_SECRET')
    if (!secret) {
      return new Response(
        JSON.stringify({ verified: false, error: 'Razorpay server secret not configured.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const expected = await computeHmacHex(
      secret,
      `${body.razorpayOrderId}|${body.razorpayPaymentId}`,
    )
    const verified = expected === body.razorpaySignature

    return new Response(
      JSON.stringify({
        verified,
        orderId: body.orderId,
        razorpayPaymentId: body.razorpayPaymentId,
      }),
      {
        status: verified ? 200 : 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ verified: false, error: String(err) }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
