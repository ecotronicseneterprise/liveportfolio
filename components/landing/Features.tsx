// "More than a page": the three things the product does after you publish. Each sentence describes code that exists today
// (Pro analytics: country, source, timing; the checklist score out of 100 plus the weekly Pro career score; the Claude and ChatGPT
// connection). Pro-only items carry a visible Pro label. Server component.
import { t } from '@/lib/onboarding/t'

const FEATURES = [
  { id: 'looking', pro: true },
  { id: 'improve', pro: false },
  { id: 'chat', pro: true, href: '#assistant' },
] as const

export default function Features() {
  return (
    <section className="w-full bg-gray-50 border-b border-gray-100" aria-labelledby="feat-h">
      <div className="w-full px-6 sm:px-10 lg:px-16 py-14 sm:py-20">
        <h2 id="feat-h" className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] mb-3 leading-tight">{t('landing.featTitle')}</h2>
        <p className="text-lg text-gray-700 leading-relaxed mb-10 max-w-2xl">{t('landing.featLede')}</p>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-5 list-none p-0 m-0">
          {FEATURES.map((f) => (
            <li key={f.id} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
              {f.pro && (
                <span className="mb-3 w-fit rounded-full bg-[#E6EFF9] px-3 py-1 text-xs font-bold text-[#084D9A]">{t('landing.proBadge')}</span>
              )}
              <h3 className="text-xl font-bold text-gray-900 mb-2 leading-snug">{t(`landing.feat.${f.id}.title`)}</h3>
              <p className="text-base text-gray-700 leading-relaxed">{t(`landing.feat.${f.id}.body`)}</p>
              {'href' in f && (
                <a href={f.href} className="mt-4 text-base font-semibold text-[#0A66C2] underline underline-offset-2 hover:text-[#084D9A]">
                  {t(`landing.feat.${f.id}.link`)} →
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
