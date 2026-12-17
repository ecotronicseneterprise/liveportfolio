'use client'

import { CREATE_HREF } from '@/lib/onboarding/entry'
import { withSrc } from '@/lib/copy/links'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { t } from '@/lib/onboarding/t'
import Logo from '@/components/Logo'
import { getSupabaseClient } from '@/lib/supabase'

export default function LandingNav() {
  const [mounted, setMounted] = useState(false)
  const [loggedIn, setLoggedIn] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      const supabase = getSupabaseClient()
      supabase.auth.getSession().then(({ data: { session } }) => {
        setLoggedIn(!!session)
      })
    } catch {
      // Supabase not configured — stay logged out state
    }
  }, [])

  const showDashboard = mounted && loggedIn

  return (
    <nav className="border-b border-gray-100 sticky top-0 z-50 bg-white/95 backdrop-blur-sm">
      <div className="w-full px-6 sm:px-10 lg:px-16 py-4 flex items-center justify-between">
        <Link href="/" aria-label={t('landing.homeLink')}><Logo /></Link>
        <div className="flex items-center gap-4">
          <Link href="/pricing" className="text-sm text-gray-600 hover:text-gray-800 transition-colors hidden sm:block">
            Pricing
          </Link>
          <Link href="/blog" className="text-sm text-gray-600 hover:text-gray-800 transition-colors hidden sm:block">
            Blog
          </Link>
          {showDashboard ? (
            <Link
              href="/dashboard"
              className="px-5 py-2 bg-[#0A66C2] text-white text-sm font-semibold rounded-full hover:bg-[#084D9A] transition-colors"
            >
              My dashboard →
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-sm text-gray-500 hover:text-gray-800 transition-colors">
                Sign in
              </Link>
              <Link
                href={withSrc(CREATE_HREF, 'nav')}
                className="px-4 sm:px-5 py-2 bg-[#0A66C2] text-white text-sm font-semibold rounded-full hover:bg-[#084D9A] transition-colors whitespace-nowrap"
              >
                <span className="sm:hidden">Start free</span>
                <span className="hidden sm:inline">Create free portfolio</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
