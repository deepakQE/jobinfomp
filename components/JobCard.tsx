import Link from 'next/link'
import { TrainFront, Shield, Landmark, GraduationCap, CalendarDays } from 'lucide-react'
import { formatDate, types, type Post } from '@/lib/post'
import { Save } from './Controls'

export default function JobCard({ job }: { job: Post }) {
  const Icon = job.category.includes('RAIL') ? TrainFront : /POLICE|DEFENCE/.test(job.category) ? Shield : job.category === 'MPESB' ? GraduationCap : Landmark
  const deadline = (job.national || job.kind === 'latest-job') && job.end
  const date = job.upcoming ? job.start : deadline || job.posted
  return <article>
    <Link className="row" href={'/jobs/' + job.slug} prefetch={false}>
      <span className="badge" data-type={job.kind}><Icon /></span>
      <div>
        <div className="meta">{job.category}<span>·</span>{types[job.kind]}</div>
        <h3>{job.title}</h3>
        <div className="facts">
          {date && <span><CalendarDays />{job.upcoming ? 'Opens ' : deadline ? job.closed ? 'Closed ' : 'Apply by ' : ''}{formatDate(date)}</span>}
          {job.count && <span>{job.count} {job.count === '1' ? 'post' : 'posts'}</span>}
          {job.reviewed && <span>PDF checked</span>}
          {job.state && <span>{job.state}</span>}
        </div>
      </div>
    </Link>
    <Save slug={job.slug} title={job.title} />
  </article>
}
