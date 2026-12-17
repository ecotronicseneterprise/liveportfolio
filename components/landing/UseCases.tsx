// "One page. Many reasons to share it.": the four uses, from lib/copy/positioning.ts. A job search is one use among four.
// The only statistic sits with the job card, because it is about hiring, and it links to its source. Server component.
import { t } from '@/lib/onboarding/t'
import { USE_CASES, USE_CASES_LEDE, USE_CASES_TITLE } from '@/lib/copy/positioning'

export { USE_CASES }
export const CANVA_SOURCE = 'https://www.businesswire.com/news/home/20250115656500/en/'

export default function UseCases() {
  return (
    <section className="w-full bg-gray-50 border-b border-gray-100" aria-labelledby="use-h">
      <div className="w-full px-6 sm:px-10 lg:px-16 py-14 sm:py-20">
        <h2 id="use-h" className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] mb-3 leading-tight">{USE_CASES_TITLE}</h2>
        <p className="text-lg text-gray-700 leading-relaxed mb-10 max-w-2xl">{USE_CASES_LEDE}</p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 list-none p-0 m-0">
          {USE_CASES.map((u) => (
            <li key={u.id} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-2 leading-snug">{u.title}</h3>
              <p className="text-base text-gray-700 leading-relaxed">{u.body}</p>
              {u.id === 'job' && (
                <p className="mt-4 border-t border-gray-100 pt-4 text-sm text-gray-700 leading-relaxed">
                  {t('landing.useEvidence')}{' '}
                  <a href={CANVA_SOURCE} target="_blank" rel="noopener noreferrer" className="text-[#0A66C2] underline underline-offset-2 hover:text-[#084D9A]">
                    {t('landing.useEvidenceSource')}
                  </a>
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
