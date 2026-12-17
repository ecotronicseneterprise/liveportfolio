/** NG shows Naira only; INTL adds a dollar estimate next to the Naira price. Unknown country: NG (the safe default, nothing is converted). */
export function regionFromCountry(country: string | null | undefined): 'NG' | 'INTL' {
  const c = (country ?? '').trim().toUpperCase()
  return !c || c === 'NG' ? 'NG' : 'INTL'
}
