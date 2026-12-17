// "Your work changes. Your portfolio should too.": keeping it current (lib/copy/positioning.ts), plus the two things it does after you
// share it. Each sentence describes code that exists today: the same link after publishing (app/api/account/slug), Pro analytics
// (country, source, timing), the checklist score out of 100 plus the weekly Pro score, and the Claude / ChatGPT connection (Pro).
// Pro-only items carry a visible Pro label. Server component.
import { t } from '@/lib/onboarding/t'
import { UPDATE_BODY, UPDATE_LINK, UPDATE_PRO, UPDATE_TITLE } from '@/lib/copy/positioning'

const EXTRAS = [
  { id: 'looking', pro: true },
  { id: 'improve', pro: false },
] as const

const ProBadge = () => <span className="mb-3 w-fit rounded-full bg-[#E6EFF9] px-3 py-1 text-xs font-bold text-[#084D9A]">{t('landing.proBadge')}</span>

export default function Features() {
  return (
    <section className="w-full bg-gray-50 border-b border-gray-100" aria-labelledby="feat-h">
      <div className="w-full px-6 sm:px-10 lg:px-16 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
        <div>
          <h2 id="feat-h" className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] mb-4 leading-tight">{UPDATE_TITLE}</h2>
          <p className="text-lg text-gray-700 leading-relaxed mb-4">{UPDATE_BODY}</p>
          <p className="text-lg text-gray-700 leading-relaxed mb-6">{UPDATE_LINK}</p>
          <div className="rounded-2xl border border-gray-200 bg-white p-6">
            <ProBadge />
            <p className="text-base text-gray-800 leading-relaxed">{UPDATE_PRO}</p>
            <a href="#assistant" className="mt-3 inline-flex min-h-11 items-center text-base font-semibold text-[#0A66C2] underline underline-offset-2 hover:text-[#084D9A]">
              {t('landing.feat.chat.link')} →
            </a>
          </div>
        </div>
        <ul className="grid grid-cols-1 gap-5 list-none p-0 m-0 content-start">
          {EXTRAS.map((f) => (
            <li key={f.id} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
              {f.pro && <ProBadge />}
              <h3 className="text-xl font-bold text-gray-900 mb-2 leading-snug">{t(`landing.feat.${f.id}.title`)}</h3>
              <p className="text-base text-gray-700 leading-relaxed">{t(`landing.feat.${f.id}.body`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
