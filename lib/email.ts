import { TAGLINE, VALUE } from '@/lib/copy/positioning'
import { Resend } from 'resend'
import { SUPPORT_EMAIL } from '@/lib/brand'
import { PLANS } from '@/lib/plans'
import { formatNaira } from '@/lib/billing/copy'

function getResend() {
  const key = process.env.RESEND_API_KEY
  if (!key) return null
  return new Resend(key)
}

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string
  subject: string
  html: string
}) {
  const resend = getResend()
  if (!resend) {
    return { success: false, error: new Error('RESEND_API_KEY is not set') }
  }

  try {
    const { data, error } = await resend.emails.send({
      from: 'liveportfolio.site <noreply@liveportfolio.site>',
      replyTo: SUPPORT_EMAIL, // replies reach the one support mailbox, not the unmonitored sender address
      to,
      subject,
      html,
    })
    if (error) {
      console.error('[Resend error]', error)
      return { success: false, error }
    }
    return { success: true, data }
  } catch (err) {
    console.error('[Resend exception]', err)
    return { success: false, error: err }
  }
}

export const emailTemplates = {
  portfolioLive: (portfolioUrl: string) => ({
    subject: 'Your portfolio is live 🚀',
    html: `
      <div style="font-family: -apple-system, sans-serif; max-width: 520px;
                  margin: 0 auto; padding: 40px 24px; color: #0A0A0A;">
        <h1 style="font-size: 24px; font-weight: 700; margin-bottom: 8px;">
          Welcome.
        </h1>
        <p style="color: #555; font-size: 15px; line-height: 1.6; margin-bottom: 24px;">
          Send it whenever someone asks what you do: in an application or a proposal, on your LinkedIn profile, in your WhatsApp status or your e-mail signature.
        </p>
        <a href="${portfolioUrl}"
           style="display: inline-block; background: #0A66C2; color: white;
                  padding: 12px 24px; border-radius: 8px; text-decoration: none;
                  font-weight: 600; font-size: 15px;">
          View my portfolio →
        </a>
        <p style="color: #888; font-size: 13px; margin-top: 32px;
                  border-top: 1px solid #eee; padding-top: 16px;">
          liveportfolio.site — ${TAGLINE}
        </p>
      </div>
    `,
  }),

  welcomeNewUser: (name: string) => ({
    subject: 'Welcome to liveportfolio.site',
    html: `
      <div style="font-family: -apple-system, sans-serif; max-width: 520px;
                  margin: 0 auto; padding: 40px 24px; color: #0A0A0A;">
        <h1 style="font-size: 24px; font-weight: 700; margin-bottom: 8px;">
          Hi ${name}, welcome aboard.
        </h1>
        <p style="color: #555; font-size: 15px; line-height: 1.6; margin-bottom: 24px;">
          Your account is set up. ${VALUE} Build and preview it free, and publish when you are ready.
        </p>
        <a href="https://liveportfolio.site/create"
           style="display: inline-block; background: #0A66C2; color: white;
                  padding: 12px 24px; border-radius: 8px; text-decoration: none;
                  font-weight: 600; font-size: 15px;">
          Build my portfolio →
        </a>
        <p style="color: #888; font-size: 13px; margin-top: 32px;
                  border-top: 1px solid #eee; padding-top: 16px;">
          liveportfolio.site — ${TAGLINE}
        </p>
      </div>
    `,
  }),

  savedProgress: (previewUrl: string) => ({
    subject: 'Your portfolio is saved and waiting',
    html: `
      <div style="font-family: -apple-system, sans-serif; max-width: 520px;
                  margin: 0 auto; padding: 40px 24px; color: #0A0A0A;">
        <h1 style="font-size: 24px; font-weight: 700; margin-bottom: 8px;">
          Your portfolio is ready.
        </h1>
        <p style="color: #555; font-size: 15px; line-height: 1.6; margin-bottom: 24px;">
          You were this close. Publish it with Basic: ${formatNaira(PLANS.basic.priceNgn ?? 0)} for 12 months, paid once.
        </p>
        <a href="${previewUrl}"
           style="display: inline-block; background: #0A66C2; color: white;
                  padding: 12px 24px; border-radius: 8px; text-decoration: none;
                  font-weight: 600; font-size: 15px;">
          Publish my portfolio →
        </a>
        <p style="color: #888; font-size: 13px; margin-top: 32px;
                  border-top: 1px solid #eee; padding-top: 16px;">
          liveportfolio.site — ${TAGLINE}
        </p>
      </div>
    `,
  }),
}
