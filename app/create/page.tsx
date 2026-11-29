import { redirect } from 'next/navigation'
import { onboardingEnabled } from '@/lib/onboarding/flag'

export const dynamic = 'force-dynamic'

export default function CreatePage() {
  redirect(onboardingEnabled() ? '/create/account' : '/create/import')
}
