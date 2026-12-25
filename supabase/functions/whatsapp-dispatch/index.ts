// Supabase Edge Function: WhatsApp Business Cloud API Template Dispatch
// Server-side secrets: WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface DispatchPayload {
  toPhone: string
  templateName: string
  variables?: string[]
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = (await req.json()) as Partial<DispatchPayload>
    if (!body.toPhone || !body.templateName) {
      return new Response(
        JSON.stringify({ sent: false, error: 'Phone number and templateName are required.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const accessToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN')
    const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')
    if (!accessToken || !phoneNumberId) {
      return new Response(
        JSON.stringify({
          sent: false,
          mode: 'sandbox-unconfigured',
          error: 'WhatsApp Cloud API credentials are not configured in server secrets.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const response = await fetch(
      `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: body.toPhone.replace(/\D/g, ''),
          type: 'template',
          template: {
            name: body.templateName,
            language: { code: 'en' },
            components: body.variables?.length
              ? [
                  {
                    type: 'body',
                    parameters: body.variables.map((text) => ({ type: 'text', text })),
                  },
                ]
              : undefined,
          },
        }),
      },
    )

    const result = await response.json()
    return new Response(
      JSON.stringify({ sent: response.ok, result }),
      {
        status: response.ok ? 200 : 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ sent: false, error: String(err) }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
