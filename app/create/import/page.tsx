import { notFound } from 'next/navigation'
import { onboardingEnabled } from '@/lib/onboarding/flag'
import ImportStep from '@/components/onboarding/ImportStep'

export const dynamic = 'force-dynamic'

// Import-first onboarding fallback for deployments where NEXT_PUBLIC_ONBOARDING_V2 is still off.
export default function Page() {
  if (!onboardingEnabled()) notFound()
  return <ImportStep />
}
