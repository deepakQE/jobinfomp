import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, CalendarDays, FileText, ListChecks, Landmark } from 'lucide-react'
import { Save } from '@/components/Controls'
import { getJob } from '@/lib/jobs'
import { archived, formatDate, types } from '@/lib/post'

type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await getJob((await params).slug)
  if (!job) return { robots: { index: false } }
  return {
    title: job.title, description: job.summary || [job.org, job.title].filter(Boolean).join(' · '),
    robots: { index: !archived(job) }, alternates: { canonical: '/jobs/' + job.slug },
  }
}

function Facts({ rows }: { rows: Record<string, string> }) {
  return <dl>{Object.entries(rows).map(([key, value]) => value &&
    <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
}

export default async function JobPage({ params }: Props) {
  const j = await getJob((await params).slug)
  if (j === null) return <section className="sheet"><h1>Notice temporarily unavailable</h1><Link href="/">Browse other notices</Link></section>
  if (!j) notFound()
  const dates = {
    Published: j.posted, 'Applications open': j.start, 'Last date': j.end,
    'Correction deadline': j.correction, 'Exam date': j.exam, 'Exam ends': j.examEnd,
    'Listing ends': j.end ? '' : j.noticeEnd,
  }
  const requirements = {
    Education: j.education, Eligibility: j.qualification, 'Age limit': j.age,
    'Application fee': j.fee || (j.kind === 'latest-job' ? 'Not confirmed. Check the original notice.' : ''),
    Selection: j.selection, Documents: j.documents,
  }
  return <section className="sheet detail">
    <div className="heading"><Link href="/"><ArrowLeft /> All notices</Link><Save slug={j.slug} title={j.title}/></div>
    <div className="meta">{j.category} · {types[j.kind]} {j.reviewed && '· PDF checked ' + formatDate(j.reviewed)}</div>
    <h1>{j.title}</h1>
    {archived(j) && <p className="offline">Archived · {j.withdrawn ? 'No longer listed by the district.' : j.closed ? 'The deadline has passed.' : 'For reference only.'}</p>}
    {j.upcoming && !archived(j) && <p className="offline">Upcoming · Applications open {formatDate(j.start)}</p>}
    {j.summary && <p>{j.summary}</p>}
    {j.kind === 'district' && <p>The district listing dates are for publication. Confirm the application deadline, eligibility and any corrections in the original documents.</p>}
    {j.kind !== 'district' && !j.verified && <p>Unverified information. Confirm dates and eligibility with the recruiting authority.</p>}
    <div className="actions">
      {j.apply && <a className="primary" href={j.apply} rel="noopener noreferrer" target="_blank">Apply online <ArrowUpRight /></a>}
      {j.pdf && <a className="primary" href={j.pdf} rel="noopener noreferrer" target="_blank"><FileText /> Notice PDF</a>}
      {j.source && <a href={j.source} rel="noopener noreferrer" target="_blank">View source <ArrowUpRight /></a>}
    </div>
    <h2><Landmark /> Overview</h2>
    <Facts rows={{ Organisation: j.org, Location: j.state, Vacancies: j.count, Salary: j.salary, Category: j.category }} />
    {Object.values(dates).some(Boolean) && <>
      <h2><CalendarDays /> Important dates</h2>
      <Facts rows={Object.fromEntries(Object.entries(dates).map(([key, day]) => [key, day && formatDate(day) + (key === 'Last date' && j.closeTime ? ' · ' + j.closeTime + ' IST' : '')]))} />
    </>}
    {Object.values(requirements).some(Boolean) && <>
      <h2><ListChecks /> Eligibility and selection</h2>
      <Facts rows={requirements} />
    </>}
    {j.instructions && !archived(j) && <div className="instructions">
      <h2>How to apply</h2><p>{j.instructions}</p>
      {j.pdf && <a href={j.pdf} target="_blank" rel="noopener noreferrer">Open original document <ArrowUpRight /></a>}
    </div>}
    <Link href={'/?cat=' + encodeURIComponent(j.category) + '#notices'}>Browse {j.category} notices →</Link>
  </section>
}
