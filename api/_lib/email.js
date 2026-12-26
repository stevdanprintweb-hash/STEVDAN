const SITE = process.env.SITE_URL || 'https://www.stevdanprints.com'

function money(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '$0.00'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function esc(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function resendConfigured() {
  return Boolean(process.env.RESEND_API_KEY)
}

export function resendFrom() {
  return process.env.RESEND_FROM || 'Stevdan Prints <hello@stevdanprints.com>'
}

export function facilityInbox() {
  const raw = process.env.PROOF_INBOX || process.env.RESEND_FROM || 'gstevdan@gmail.com'
  const match = String(raw).match(/<([^>]+)>/)
  return (match ? match[1] : String(raw)).trim() || 'gstevdan@gmail.com'
}

export async function sendResendEmail({ to, subject, html, replyTo } = {}) {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    return { ok: false, skipped: true, error: 'RESEND_API_KEY is not set.' }
  }
  const recipients = (Array.isArray(to) ? to : [to]).map((item) => String(item || '').trim().toLowerCase()).filter(Boolean)
  if (!recipients.length) {
    return { ok: false, error: 'Missing email recipient.' }
  }
  const payload = {
    from: resendFrom(),
    to: recipients,
    subject: String(subject || 'Stevdan Prints').slice(0, 200),
    html: String(html || ''),
  }
  if (replyTo) payload.reply_to = String(replyTo).trim().toLowerCase()

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      return {
        ok: false,
        error: data?.message || data?.error?.message || `Resend failed (${response.status}).`,
        status: response.status,
      }
    }
    return { ok: true, id: data?.id || null }
  } catch (error) {
    return { ok: false, error: error?.message || 'Resend request failed.' }
  }
}

export function orderConfirmationHtml(order) {
  const customer = order?.customer || {}
  const items = Array.isArray(order?.items) ? order.items : []
  const lines = items
    .map(
      (item) =>
        `<li style="margin:0 0 8px;"><strong>${esc(item.name || item.design || 'Print item')}</strong><br>${esc(
          [item.design, item.size, item.stock, item.qty ? `qty ${item.qty}` : '', item.proof]
            .filter(Boolean)
            .join(' · '),
        )} · ${esc(money(item.price))}</li>`,
    )
    .join('')
  const ship =
    order?.method === 'pickup'
      ? 'Pickup at Hicksville facility'
      : order?.method === 'faster'
        ? 'Faster shipping'
        : 'Ground shipping'
  const statusUrl = `${SITE}/order-status.html`
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;background:#15131d;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#15131d;padding:28px 12px 40px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff9f0;border-radius:20px;overflow:hidden;">
        <tr><td style="background:#15131d;padding:26px 32px;">
          <p style="margin:0;font-family:Georgia,serif;font-size:26px;color:#fff9f0;">Stevdan <span style="color:#c4b5fd;">Prints</span></p>
        </td></tr>
        <tr><td style="padding:28px 32px 8px;">
          <p style="margin:0;font-family:Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;font-size:12px;color:#5426a3;">Order confirmation</p>
          <h1 style="margin:10px 0 0;font-family:Georgia,serif;font-size:34px;line-height:1.1;color:#15131d;">${esc(order?.id || 'Order')}</h1>
        </td></tr>
        <tr><td style="padding:8px 32px 0;font-family:Arial,sans-serif;font-size:16px;line-height:1.55;color:#15131d;">
          Hello ${esc(customer.name || 'there')}. We saved your print order. Keep this email with your ticket.
        </td></tr>
        <tr><td style="padding:18px 32px 0;font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#15131d;">
          <ul style="margin:0;padding-left:18px;">${lines || '<li>No line items listed.</li>'}</ul>
        </td></tr>
        <tr><td style="padding:18px 32px 0;font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#15131d;">
          <p style="margin:0;"><strong>Ship / pickup:</strong> ${esc(ship)} · ${esc(money(order?.shipping))}</p>
          <p style="margin:8px 0 0;"><strong>Payment:</strong> ${esc(order?.paymentLabel || order?.payment || 'Cash on delivery')}</p>
          <p style="margin:8px 0 0;"><strong>Total:</strong> ${esc(money(order?.total))}</p>
          <p style="margin:8px 0 0;">${esc(customer.street || '')}<br>${esc(customer.city || '')}${customer.city ? ',' : ''} ${esc(customer.state || '')} ${esc(customer.zip || '')}</p>
        </td></tr>
        <tr><td style="padding:22px 32px 8px;">
          <a href="${esc(statusUrl)}" style="background:#ffd84d;color:#15131d;text-decoration:none;font-family:Arial,sans-serif;font-weight:700;padding:14px 22px;border-radius:999px;display:inline-block;">Check order status</a>
        </td></tr>
        <tr><td style="padding:8px 32px 28px;font-family:Arial,sans-serif;font-size:13px;line-height:1.5;color:#5c5348;">
          Access token (keep private): <code>${esc(order?.accessToken || 'saved on your browser ticket')}</code>
        </td></tr>
        <tr><td style="background:#15131d;padding:18px 32px;font-family:Arial,sans-serif;font-size:12px;color:#d9d0e8;">
          Stevdan Prints · 459 S Broadway, Hicksville, NY 11801 · (646) 796-8947
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

export async function sendOrderConfirmation(order) {
  if (!resendConfigured()) {
    return {
      ok: false,
      skipped: true,
      error: 'No confirmation email is sent until RESEND_API_KEY is set. Keep this ticket.',
    }
  }
  const email = String(order?.customer?.email || '')
    .trim()
    .toLowerCase()
  if (!email) {
    return { ok: false, error: 'Order has no customer email.' }
  }

  const customerResult = await sendResendEmail({
    to: email,
    subject: `Order confirmed · ${order.id}`,
    html: orderConfirmationHtml(order),
  })
  if (!customerResult.ok) {
    return {
      ok: false,
      shop: false,
      error: customerResult.error || 'The confirmation email did not send.',
    }
  }

  const desk = facilityInbox()
  let shop = true
  if (desk && desk !== email) {
    const facilityResult = await sendResendEmail({
      to: desk,
      subject: `New order · ${order.id} · ${money(order.total)}`,
      html: orderConfirmationHtml(order),
      replyTo: email,
    })
    shop = Boolean(facilityResult.ok)
  }

  return {
    ok: true,
    shop,
    error: shop ? '' : 'Customer email sent. The facility copy did not send.',
  }
}
