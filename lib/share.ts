// One set of share links for a live portfolio, worded for any use (a job, a client, a panel, a talk), not only for job hunting.
// LinkedIn takes only the URL; the others get one short line. No "built with" plug: people share their own work, not our ad.

import { SHARE_LINE } from '@/lib/copy/positioning'

export type ShareChannel = 'whatsapp' | 'linkedin' | 'x' | 'email'

export const SHARE_TEXT = SHARE_LINE
export const SHARE_SUBJECT = 'My portfolio'

export function shareLinks(url: string): { channel: ShareChannel; label: string; href: string }[] {
  const line = `${SHARE_TEXT} ${url}`
  return [
    { channel: 'linkedin', label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
    { channel: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(line)}` },
    { channel: 'x', label: 'X', href: `https://x.com/intent/post?text=${encodeURIComponent(line)}` },
    { channel: 'email', label: 'Email', href: `mailto:?subject=${encodeURIComponent(SHARE_SUBJECT)}&body=${encodeURIComponent(line)}` },
  ]
}
