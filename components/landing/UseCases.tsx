// "Who it's for": the use cases, not a list of job titles. The portfolio is for anyone without one, so a job search is one use among five.
// The only statistic sits with the job use case, because it is about hiring, and it links to its source. Server component.
import { t } from '@/lib/onboarding/t'

export const USE_CASES = ['job', 'clients', 'role', 'study', 'speaking'] as const
export const CANVA_SOURCE = 'https://www.businesswire.com/news/home/20250115656500/en/'

export default function UseCases() {
  return (
    <section className="w-full bg-gray-50 border-b border-gray-100" aria-labelledby="use-h">
      <div className="w-full px-6 sm:px-10 lg:px-16 py-14 sm:py-20">
        <h2 id="use-h" className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] mb-3 leading-tight">{t('landing.useTitle')}</h2>
        <p className="text-lg text-gray-700 leading-relaxed mb-10 max-w-2xl">{t('landing.useLede')}</p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 list-none p-0 m-0">
          {USE_CASES.map((id) => (
            <li key={id} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-2 leading-snug">{t(`landing.use.${id}.title`)}</h3>
              <p className="text-base text-gray-700 leading-relaxed">{t(`landing.use.${id}.body`)}</p>
              {id === 'job' && (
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
