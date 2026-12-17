// Testimonials from real customers only: each one was given with consent and approved by the owner before it can appear here.
// No invented quotes, ever. With nothing approved the section renders nothing at all, so the page never shows an empty slot.
import { t } from '@/lib/onboarding/t'

export type Testimonial = { id: string; quote: string; name: string; role?: string | null; gift?: boolean }

export default function Testimonials({ items }: { items: Testimonial[] }) {
  if (!items.length) return null
  return (
    <section className="w-full border-b border-gray-100" aria-labelledby="quotes-h">
      <div className="w-full px-6 sm:px-10 lg:px-16 py-14 sm:py-20">
        <h2 id="quotes-h" className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] mb-10 leading-tight">{t('landing.testimonialsTitle')}</h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 list-none p-0 m-0">
          {items.map((q) => (
            <li key={q.id}>
              <figure className="m-0 flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
                <blockquote className="m-0 flex-1 text-lg text-gray-900 leading-relaxed">&ldquo;{q.quote}&rdquo;</blockquote>
                <figcaption className="mt-4 text-sm text-gray-700">
                  <span className="font-semibold text-gray-900">{q.name}</span>
                  {q.role ? <>, {q.role}</> : null}
                  {q.gift ? <span className="block text-xs text-gray-600 mt-1">{t('landing.testimonialGift')}</span> : null}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
