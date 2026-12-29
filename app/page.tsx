import Link from 'next/link'
import { Search, Layers, MapPin, ArrowUpRight, LibraryBig, RotateCw, LayoutGrid, BriefcaseBusiness, Ticket, Trophy, KeyRound, CalendarDays, Archive } from 'lucide-react'
import JobCard from '@/components/JobCard'
import { directory, snapshots } from '@/lib/jobs'
import { archived, types } from '@/lib/post'

const icons = [LayoutGrid, BriefcaseBusiness, Ticket, Trophy, KeyRound, CalendarDays, MapPin, Archive]

export const metadata = { alternates: { canonical: '/' } }
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function Home({ searchParams }: Props) {
  const params = await searchParams
  const get = (key: string) => (Array.isArray(params[key]) ? params[key][0] : params[key])?.trim() || ''
  const q = get('q').slice(0, 100)
  const cat = get('cat').toUpperCase()
  const state = get('state')
  const scope = get('scope')
  const saved = get('saved') === '1'
  const type = get('archive') ? 'archive' : get('type')
  const { jobs, offline } = await directory()
  const all = saved || type === 'archive' ? [...jobs, ...snapshots()] : jobs
  const values = (key: 'category' | 'state') => [...new Set(all.map(j => j[key]).filter(Boolean))].sort()
  const filtered = all.filter(j => {
    const central = j.national || j.state === 'All India'
    if (scope === 'central' && !central) return false
    if (scope === 'state' && (central || !j.state)) return false
    if ((cat && j.category !== cat) || (state && j.state !== state)) return false
    return [j.title, j.org, j.category, j.state, j.qualification].join(' ').toLowerCase().includes(q.toLowerCase())
  })
  const results = filtered.filter(j => {
    if (type === 'archive') return archived(j)
    if (!saved && archived(j)) return false
    if (type === 'district') return j.slug.startsWith('district-')
    return !type || j.kind === type
  })
  results.sort((a, b) => b.posted.localeCompare(a.posted))
  function href(tab: string, page = 1, region = scope) {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries({ q, cat, state, scope: region, type: tab, saved: saved ? '1' : '', page: page > 1 ? String(page) : '' }))
      if (value) query.set(key, value)
    return '/?' + query + '#notices'
  }
  const pages = Math.ceil(results.length / 12)
  const page = Math.max(1, Math.min(pages, parseInt(get('page')) || 1))
  const list = <div className="cards">{(saved ? results : results.slice((page-1)*12, page*12))
    .map(job => <JobCard key={job.slug} job={job} />)}</div>

  return <>
    <section className="hero">
      <div className="intro">
        <div className="eyebrow"><MapPin size={15} /> All India · Government recruitment</div>
        <h1>{saved ? 'Saved notices' : <>Find your next<br/><em>government job.</em></>}</h1>
        <p>{saved ? 'Your bookmarks on this device.' : 'Vacancies, exam dates and results in one place.'}</p>
      </div>
      <form key={JSON.stringify([q,cat,state])} role="search" action="/" className="search">
        {scope && <input type="hidden" name="scope" value={scope} />}
        {saved && <input type="hidden" name="saved" value="1" />}
        {type && <input type="hidden" name="type" value={type} />}
        <label><Search /><input aria-label="Search notices" type="search" name="q" defaultValue={q} maxLength={100} placeholder="Search jobs, exams or departments" /></label>
        <label><Layers /><select name="cat" aria-label="Category" defaultValue={cat}>
          <option value="">All categories</option>{values('category').map(c => <option key={c}>{c}</option>)}
        </select></label>
        {values('state').length > 0 && <label><MapPin /><select name="state" aria-label="State" defaultValue={state}>
          <option value="">All locations</option>{values('state').map(s => <option key={s}>{s}</option>)}
        </select></label>}
        <button className="primary">Search</button>
      </form>
    </section>
    <div className="tabs" id="notices">
      {Object.entries({ '': 'All updates', ...types }).map(([key, label], index) => {
        const Icon = icons[index]
        return <Link key={key} scroll={false} aria-current={type === key ? 'page' : undefined} prefetch={false} href={href(key)}><Icon />{label}</Link>})}
    </div>
    <div className="columns">
      <section>
        <div className="regions">
          {Object.entries({ '': 'All India', central: 'National boards', state: 'State & district' }).map(([key,label]) =>
            <Link key={key} prefetch={false} aria-current={scope === key ? 'page' : undefined} href={href(type, 1, key)}>{label}</Link>)}
        </div>
        <div className="heading"><h2>{saved ? 'Bookmarks' : type === 'archive' ? 'Archive' : 'Latest notices'}</h2>
          {(q || cat || state || type || scope) && <Link href={saved ? '/?saved=1' : '/'}>Clear filters</Link>}
        </div>
        {offline && <div className="offline">Main feed unavailable. Showing available records only.<form>
          {Object.entries({ q, cat, state, scope, type, saved: saved ? "1" : "" }).map(([key, value]) =>
            value && <input key={key} type="hidden" name={key} value={value} />)}
          <button><RotateCw size={14}/> Retry</button>
        </form></div>}
        {saved ? <div className="saved">{list}<p className="empty">No matching bookmarks. Tap a bookmark to save a notice on this device.</p></div> : results.length ? list :
          <p className="empty">No matching notices. <Link href="/">View all updates</Link></p>}
        {!saved && pages > 1 && <div className="pager">
          {page > 1 && <Link href={href(type, page-1)}>Previous</Link>}
          <span>{page} / {pages}</span>{page < pages && <Link href={href(type, page+1)}>Next</Link>}
        </div>}
      </section>
      <aside><h2><LibraryBig /> Official portals</h2>
        {Object.entries({ UPSC: 'www.upsc.gov.in', SSC: 'ssc.gov.in', ISRO: 'www.isro.gov.in', MPESB: 'esb.mp.gov.in', MPPSC: 'mppsc.mp.gov.in' })
          .map(([name, host]) => <a key={host} href={'https://' + host} target="_blank" rel="noopener noreferrer">
            <span>{name}<small>{host}</small></span><ArrowUpRight /></a>)}
      </aside>
    </div>
  </>
}
