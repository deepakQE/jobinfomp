import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { BriefcaseBusiness } from 'lucide-react'
import ThemeProvider from '@/components/ThemeProvider'
import { Navigation, Analytics } from '@/components/Controls'
import { SITE } from '@/lib/jobs'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'JobInfo MP | Government jobs, admit cards and results', template: '%s | JobInfo MP' },
  description: 'Find central and state government recruitment notices, exam dates, admit cards, answer keys and results.',
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION ?? '3SHWAfPdpGoxmz6I0RADAixxHUEUBAO172yeGoaEHp4' },
  openGraph: { type: 'website', siteName: 'JobInfo MP', locale: 'en_IN' },
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get('x-nonce') || undefined
  return <html lang="en-IN" suppressHydrationWarning>
    <body>
      <ThemeProvider nonce={nonce}>
        <a className="skip" href="#main">Skip to content</a>
        <header><div className="wrap bar">
          <Link className="brand" href="/"><span><BriefcaseBusiness size={23} /></span>JobInfo<b>MP</b></Link>
          <Navigation />
        </div></header>
        <main className="wrap" id="main">{children}</main>
        <footer className="wrap">
          <span>Independent portal · Check official notices before applying.</span>
          <Link href="/about">About</Link><Link href="/privacy">Privacy</Link><Link href="/contact">Contact</Link>
          <Analytics nonce={nonce} />
        </footer>
      </ThemeProvider>
    </body>
  </html>
}
