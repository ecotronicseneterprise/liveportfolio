import { notFound } from 'next/navigation'
import { onboardingEnabled } from '@/lib/onboarding/flag'
import GenerateStep from '@/components/onboarding/GenerateStep'

export const dynamic = 'force-dynamic'

// New onboarding flow (NEXT_PUBLIC_ONBOARDING_V2=true). When it is off, /create falls back to /create/import.
export default function Page() {
  if (!onboardingEnabled()) notFound()
  return <GenerateStep />
}
