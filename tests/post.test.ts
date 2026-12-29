import { describe, expect, it } from 'vitest'
import { archived, post } from '../lib/post'

const today = '2026-12-29'
const job = { verified: true, apply_url: 'https://example.org/apply', last_date: today }

describe('notice display', () => {
  it('allows verified applications through the deadline', () => {
    expect(post(job, today).apply).toBe(job.apply_url)
  })
  it('never offers an unsafe, expired, upcoming or unverified application', () => {
    for (const change of [{ verified: false }, { last_date: null }, { last_date: '2026-12-28' },
      { start_date: '2027-01-01' }, { apply_url: 'javascript:void(0)' }, { post_type: 'result' }]) {
      expect(post({ ...job, ...change }, today).apply).toBe('')
    }
  })
  it('reads serialized exam and start dates from imported records', () => {
    const important_dates = JSON.stringify([
      { label: 'Application starts', date: '2027-01-02' },
      { label: 'Exam date', date: '2027-03-02' },
    ])
    expect(post({ ...job, important_dates }, today)).toMatchObject({ exam: '2027-03-02', upcoming: true, apply: '' })
  })
  it('keeps offline records in the archive', () => {
    const record = post(job, today, true)
    expect(archived(record)).toBe(true)
    expect(record.apply).toBe('')
  })
  it('maps legacy fields without discarding unknown vacancy counts', () => {
    const result = post({ post_type: 'admit_card', organization: 'MPESB', application_deadline: today }, today)
    expect(result).toMatchObject({ kind: 'admit-card', org: 'MPESB', end: today, count: '' })
  })
})

it('uses the precise national deadline and hides the application before opening', () => {
  const row = { ...job, slug: 'india-test', close_time: '18:00' }
  expect(post({ ...row, start_date: '2027-01-14' }, today).apply).toBe('')
  expect(post(row, today, false, '17:59').apply).toBe(job.apply_url)
  expect(archived(post(row, today, false, '18:00'))).toBe(true)
})
