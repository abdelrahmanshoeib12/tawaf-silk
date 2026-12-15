export interface EmailResult {
  sent: boolean;
  provider: 'resend' | 'none';
  reason?: string;
}

export async function sendAdminNotificationEmail(params: {
  toEmail: string;
  subject: string;
  htmlBody: string;
}): Promise<EmailResult> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL || '').trim();

  if (!apiKey || !fromEmail || !params.toEmail) {
    return {
      sent: false,
      provider: 'none',
      reason: 'Resend API key, sender address, or administrator email is not configured.'
    };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.toEmail],
        subject: params.subject,
        html: params.htmlBody
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      return { sent: false, provider: 'resend', reason: `Resend HTTP ${res.status}: ${errText.slice(0, 120)}` };
    }
    return { sent: true, provider: 'resend' };
  } catch (err: any) {
    return { sent: false, provider: 'resend', reason: err?.message || 'Network failure' };
  }
}
