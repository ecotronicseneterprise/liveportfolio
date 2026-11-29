import { notFound } from 'next/navigation'
import { onboardingEnabled } from '@/lib/onboarding/flag'
import ReviewStep from '@/components/onboarding/ReviewStep'

export const dynamic = 'force-dynamic'

// New onboarding flow (NEXT_PUBLIC_ONBOARDING_V2=true). When it is off, /create falls back to /create/import.
export default function Page() {
  if (!onboardingEnabled()) notFound()
  return <ReviewStep />
}
