import boards from '../data/boards.json'
import national from '../data/national.json'
import reviewed from '../data/reviewed.json'
import { cache } from 'react'
import first from '../data/job-posts-2026-10-12.json'
import second from '../data/job-posts-2026-10-12-followup.json'
import { slugify } from '../scripts/job-import-logic'
import { supabase } from './supabase'
import { post, todayIST } from './post'

export const SITE = new URL(process.env.NEXT_PUBLIC_SITE_URL || process.env.URL ||
  (process.env.NODE_ENV === 'production' ? 'https://jobinfomp.netlify.app' : 'http://localhost:3000')).origin

export function snapshots() {
  const today = todayIST()
  return [...first, ...second].map(row =>
    post({ ...row, slug: 'archive-' + slugify(row.title) }, today, true))
}

export const readPosts = cache(async (slug?: string, limit = 1000) => {
  if (!supabase) return null
  const signal = AbortSignal.timeout(4500)
  for (const legacy of [true, false]) {
    const query = supabase.from('job_posts').select('*')
      .eq(legacy ? 'is_published' : 'status', legacy ? true : 'published')
      .order('created_at', { ascending: false }).limit(limit)
    if (slug) query.eq('slug', slug)
    const { data, error } = await query.abortSignal(signal).retry(false)
    if (!error) {
      const today = todayIST()
      return data.map(row => post(row, today)).filter(j => j.title && /^[\w-]+$/.test(j.slug))
    }
    if (!legacy || !['42703', 'PGRST204'].includes(error.code)) {
      console.error('Job feed unavailable', error.code || 'network')
      return null
    }
  }
  return null
})

export function districtPosts(rows: Record<string, unknown>[] | null, today = todayIST()) {
  if (!rows) return reviewed.map(item => post(item, today))
  return rows.map(row => {
    const board = String(row.district)
    if (board === 'upsc' || board === 'isro') {
      const isro = board === 'isro'
      return post({
        ...row, state: 'All India', category: board, org: isro ? 'ISRO' : 'UPSC',
        last_date: row.notice_end, start_date: isro ? row.posted_date : '',
        post_type: isro ? 'latest-job' : 'exam-update',
        summary: 'Check the official source for eligibility, category restrictions and corrections.',
      }, today)
    }
    const review = reviewed.find(item => item.slug === row.slug && item.pdf === row.pdf
      && item.last_date === row.notice_end && item.posted_date === row.posted_date)
    return post({
      ...row, category: row.district, state: boards[board as keyof typeof boards],
      post_type: review ? 'latest-job' : 'district', ...review,
    }, today)
  })
}

const districts = cache(async () => {
  if (!supabase || process.env.DISTRICT_SYNC !== 'enabled') return districtPosts(null)
  const { data, error } = await supabase.from('district_notices').select('*')
    .order('listed', { ascending: false }).order('posted_date', { ascending: false })
    .abortSignal(AbortSignal.timeout(4500)).retry(false)
  if (error) console.error('District feed unavailable', error.code || 'network')
  return districtPosts(data)
})

export async function directory() {
  const [live, local] = await Promise.all([readPosts(), districts()])
  const checked = national.filter(item => !local.some(j => j.source === item.source_url))
    .map(item => post(item, todayIST()))
  const priority = [...checked, ...local]
  const slugs = new Set(priority.map(j => j.slug))
  const jobs = [...priority, ...(live ?? []).filter(j => !slugs.has(j.slug))]
  return { jobs, offline: !live }
}

export async function getJob(slug: string) {
  if (slug.startsWith('india-')) {
    const { jobs } = await directory()
    return jobs.find(j => j.slug === slug)
  }
  if (slug.startsWith('district-')) return (await districts()).find(j => j.slug === slug)
  const local = slug.startsWith('archive-') && snapshots().find(j => j.slug === slug)
  if (local) return local
  const list = await readPosts(slug, 1)
  return list === null ? null : list[0]
}
