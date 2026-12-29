export const types = {
  'latest-job': 'Jobs', 'admit-card': 'Admit cards', result: 'Results',
  'answer-key': 'Answer keys', 'exam-update': 'Exam updates', district: 'District notices', archive: 'Archive'
}
export type Kind = keyof typeof types
export const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
export function formatDate(date: string) {
  return new Date(date + 'T12:00:00+05:30').toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata'
  })
}
function link(value: unknown) {
  if (typeof value !== 'string' || !URL.canParse(value)) return ''
  const url = new URL(value)
  return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''
}
function importedDates(value: unknown) {
  if (typeof value === 'string') {
    try { value = JSON.parse(value) } catch { return {} }
  }
  if (!Array.isArray(value)) return {}
  return Object.fromEntries(value.filter(item => item?.label).map(item => [item.label, item.date]))
}

export function post(row: Record<string, unknown>, today: string, snapshot = false, time = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata" }).slice(0, 5)) {
  const str = (v: unknown) => typeof v === 'string' || typeof v === 'number' ? String(v).trim() : ''
  const date = (v: unknown) => /^\d{4}-\d\d-\d\d/.test(str(v)) ? str(v).slice(0, 10) : ''
  const kind = str(row.post_type || 'latest-job').replaceAll('_', '-').replace(/^job$/, 'latest-job')
  const dates = importedDates(row.important_dates)
  const end = date(row.last_date ?? row.application_deadline ?? dates['Last date'])
  const start = date(row.start_date ?? dates['Application starts'])
  const noticeEnd = date(row.notice_end)
  const closeTime = str(row.close_time)
  const closed = Boolean(end && (end < today || (end === today && closeTime && time >= closeTime)))
  const withdrawn = row.listed === false
  const inactive = withdrawn || Boolean(noticeEnd && noticeEnd < today)
  const upcoming = Boolean(start && start > today)
  const category = str(row.category).toUpperCase() || 'OTHER'
  const active = !inactive && !snapshot && kind === 'latest-job' && end && !closed && !upcoming
  return {
    slug: str(row.slug), title: str(row.title), category, state: str(row.state),
    salary: str(row.salary ?? row.pay_scale), age: str(row.age_limit), education: str(row.education),
    selection: str(row.selection ?? row.selection_process), documents: str(row.documents),
    instructions: str(row.how_to_apply), pdf: link(row.pdf ?? row.notification_pdf),
    reviewed: date(row.reviewed_on), noticeEnd, inactive, withdrawn, closeTime, national: str(row.slug).startsWith("india-"),
    correction: date(row.correction_last_date ?? dates['Correction last date']),
    examEnd: date(row.exam_end_date ?? dates['Exam end date']),
    org: str(row.organization ?? row.org), summary: str(row.short_summary ?? row.summary),
    qualification: str(row.eligibility ?? row.qualification), fee: str(row.application_fee_text ?? row.fee),
    count: str(row.total_vacancy ?? row.posts ?? row.vacancies),
    posted: date(row.notification_date || row.posted_date || row.created_at),
    exam: date(row.exam_date ?? dates['Exam date']), start, end, closed, upcoming, snapshot,
    kind: (Object.hasOwn(types, kind) ? kind : 'exam-update') as Kind,
    source: link(row.official_link ?? row.official_url ?? row.source_url),
    apply: active && row.verified === true ? link(row.apply_url) : '',
    verified: !snapshot && row.verified === true,
  }
}
export type Post = ReturnType<typeof post>
export const archived = (job: Post) => job.snapshot || job.inactive || job.kind === 'archive' || ((job.kind === 'latest-job' || job.national) && job.closed)
