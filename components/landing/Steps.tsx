// "Creating your portfolio doesn't have to be difficult.": the three steps, from lib/copy/positioning.ts. Server component.
import Link from 'next/link'
import { CREATE_HREF } from '@/lib/onboarding/entry'
import { CTA, STEPS, STEPS_LEDE, STEPS_NOTE, STEPS_TITLE } from '@/lib/copy/positioning'
import { withSrc } from '@/lib/copy/links'

export default function Steps() {
  return (
    <section className="w-full border-b border-gray-100" aria-labelledby="how-h">
      <div className="w-full px-6 sm:px-10 lg:px-16 py-14 sm:py-20">
        <h2 id="how-h" className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] mb-3 leading-tight">{STEPS_TITLE}</h2>
        <p className="text-lg text-gray-700 leading-relaxed mb-10 max-w-2xl">{STEPS_LEDE}</p>
        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-0 border border-gray-200 rounded-2xl overflow-hidden list-none p-0 m-0">
          {STEPS.map((s, i) => (
            <li key={s.n} className={`p-8 sm:p-10 bg-white${i < STEPS.length - 1 ? ' border-b sm:border-b-0 sm:border-r border-gray-200' : ''}`}>
              <div className="text-sm font-bold text-[#084D9A] mb-4" aria-hidden="true">{s.n}</div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">{s.title}</h3>
              <p className="text-base text-gray-600 leading-[1.7]">{s.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
          <Link href={withSrc(CREATE_HREF, 'steps')} className="inline-flex min-h-12 w-fit items-center px-6 py-3 bg-[#0A66C2] text-white text-base font-bold rounded-full hover:bg-[#084D9A] transition-colors">{CTA}</Link>
          <p className="text-base text-gray-700">{STEPS_NOTE}</p>
        </div>
        <p className="text-sm text-gray-600 mt-6">
          Not sure <Link href="/what-is-a-portfolio" className="text-[#0A66C2] underline underline-offset-2 hover:text-[#084D9A]">what a portfolio is</Link> and whether you need one? We explain it here.
        </p>
      </div>
    </section>
  )
}
