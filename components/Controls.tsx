'use client'

import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Bookmark, Compass, Moon, Sun } from 'lucide-react'

function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh)
  return () => window.removeEventListener('storage', refresh)
}
function usePreference(key: string) {
  const enabled = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key) === '1' } catch { return false }
  }, () => false)
  function toggle() {
    try {
      if (enabled) localStorage.removeItem(key)
      else localStorage.setItem(key, '1')
      window.dispatchEvent(new Event('storage'))
    } catch { alert('Allow site storage to save this preference.') }
  }
  return [enabled, toggle] as const
}

export function Navigation() {
  const { resolvedTheme, setTheme } = useTheme()
  const home = usePathname() === '/'
  const saved = useSearchParams().get('saved') === '1'
  return <>
    <nav>
      <Link aria-current={home && !saved ? 'page' : undefined} href="/"><Compass />Explore</Link>
      <Link aria-current={home && saved ? 'page' : undefined} href="/?saved=1"><Bookmark />Saved</Link>
    </nav>
    <button className="circle theme" aria-label="Switch colour theme"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}><Moon /><Sun /></button>
  </>
}

export function Save({ slug, title }: { slug: string, title: string }) {
  const [saved, toggle] = usePreference('saved:' + slug)
  return <button className="circle save" aria-label={'Save ' + title} aria-pressed={saved} onClick={toggle}>
    <Bookmark fill={saved ? 'currentColor' : 'none'} />
  </button>
}

export function Analytics({ nonce }: { nonce?: string }) {
  const [allowed, toggle] = usePreference('analytics')
  const id = process.env.NEXT_PUBLIC_GA_ID ?? (process.env.NODE_ENV === 'production' ? 'G-PTPYQDG5ME' : undefined)
  if (!id || !/^G-[A-Z0-9]+$/.test(id)) return null
  return <>
    <button onClick={() => { toggle(); if (allowed) location.reload() }}>{allowed ? 'Disable analytics' : 'Allow analytics'}</button>
    {allowed && <>
      <Script nonce={nonce} src={'https://www.googletagmanager.com/gtag/js?id=' + id} />
      <Script nonce={nonce} id="analytics">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}',{allow_google_signals:false});`}</Script>
    </>}
  </>
}
