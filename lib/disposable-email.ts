// Throwaway (disposable) e-mail domains. Used twice: signups from these domains are refused by the Supabase "before user created"
// hook (app/api/auth/before-user-created), and any account that already uses one is left out of every metric (lib/metrics/exclude.ts).
// A curated list of the common services, not every one in existence. Add a domain here (lower case) to block it everywhere.
export const DISPOSABLE_DOMAINS: ReadonlySet<string> = new Set([
  '10minutemail.com', '10minutemail.net', '20minutemail.com', '33mail.com', 'anonaddy.me', 'burnermail.io', 'byom.de',
  'dispostable.com', 'discard.email', 'discardmail.com', 'dropmail.me', 'emailondeck.com', 'emailfake.com', 'fakeinbox.com',
  'fakemail.net', 'getairmail.com', 'getnada.com', 'guerrillamail.biz', 'guerrillamail.com', 'guerrillamail.de',
  'guerrillamail.info', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamailblock.com', 'harakirimail.com', 'inboxbear.com',
  'incognitomail.org', 'jetable.org', 'mail.tm', 'mail-temp.com', 'mailcatch.com', 'maildrop.cc', 'mailinator.com',
  'mailinator.net', 'mailnesia.com', 'mailpoof.com', 'mailsac.com', 'mintemail.com', 'moakt.com', 'mohmal.com', 'mytemp.email',
  'nada.email', 'sharklasers.com', 'grr.la', 'pokemail.net', 'spam4.me', 'spamgourmet.com', 'spambox.us', 'tempail.com',
  'tempinbox.com', 'tempmail.com', 'tempmail.net', 'tempmail.dev', 'temp-mail.org', 'temp-mail.io', 'tempmailo.com',
  'tempr.email', 'throwawaymail.com', 'trashmail.com', 'trashmail.de', 'trashmail.net', 'yopmail.com', 'yopmail.fr',
  'yopmail.net', 'cool.fr.nf', 'jetable.fr.nf', 'mvrht.net', 'emltmp.com', 'tmpmail.org', 'tmpmail.net', 'tmails.net',
  'fexbox.org', 'inboxkitten.com', 'linshiyouxiang.net', 'mailto.plus', 'rover.info', 'chitthi.in', 'firemailbox.club',
  'vomoto.com', 'tmpeml.com', 'minuteinbox.com', 'mail7.io', 'mailbox.in.ua', 'zetmail.com', 'spamdecoy.net',
  // Seen in LivePortfolio's own sign-ups (reported by the owner, December 2026)
  'necub.com', 'bankours.com', 'gotypes.com', 'gmeenramy.com', 'linuzer.com', 'jobkeeping.com', 'epaiy.com', 'nullbox.asia',
  '37xiao.com', 'hopefunder.com',
])

/** The domain part of an address, lower case, or '' when there is none. */
export function emailDomain(email: string | null | undefined): string {
  const at = (email ?? '').lastIndexOf('@')
  return at < 0 ? '' : (email as string).slice(at + 1).trim().toLowerCase().replace(/\.$/, '')
}

/** True for an address on a disposable domain, including its subdomains (x.mailinator.com). */
export function isDisposableEmail(email: string | null | undefined): boolean {
  const domain = emailDomain(email)
  if (!domain) return false
  const parts = domain.split('.')
  for (let i = 0; i < parts.length - 1; i++) if (DISPOSABLE_DOMAINS.has(parts.slice(i).join('.'))) return true
  return false
}
