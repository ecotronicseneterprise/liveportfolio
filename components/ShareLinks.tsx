'use client'
// The share buttons for a live portfolio (dashboard, Pro overview, the "you're live" screen). Each click records share_click with the
// channel and where it was pressed, so the daily report can show whether people share after publishing. The link opens either way.
import { shareLinks } from '@/lib/share'
import { track } from '@/lib/track'

export default function ShareLinks({ url, surface, className }: { url: string; surface: string; className: string }) {
  return (
    <>
      {shareLinks(url).map((l) => (
        <a
          key={l.channel}
          href={l.href}
          {...(l.channel === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
          className={className}
          onClick={() => track('share_click', { channel: l.channel, surface })}
        >
          {l.label}
        </a>
      ))}
    </>
  )
}
