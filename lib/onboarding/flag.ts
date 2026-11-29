// The new onboarding flow (/create/account … /create/generate) is the primary path. NEXT_PUBLIC_ONBOARDING_V2 is baked
// in at build time; the step pages call notFound() when it is not exactly "true", and /create falls back to
// /create/import for deployments that still have the import-first flow enabled. /auth/confirm is NOT gated: Supabase
// e-mail links must keep working whatever the flag says.
export function onboardingEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ONBOARDING_V2 === 'true'
}
