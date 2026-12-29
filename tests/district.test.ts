import { expect, it } from 'vitest'
import { districtPosts } from '../lib/jobs'
import { archived } from '../lib/post'
import reviewed from '../data/reviewed.json'

const { slug, pdf, posted_date, last_date } = reviewed[0]
const row = { district: 'betul', slug, pdf, posted_date, notice_end: last_date, title: 'Original listing' }

it('archives after the final IST day and hides withdrawn notices', () => {
  expect(archived(districtPosts([row], last_date)[0])).toBe(false)
  expect(archived(districtPosts([row], '2027-01-21')[0])).toBe(true)
  expect(archived(districtPosts([{ ...row, listed: false }], last_date)[0])).toBe(true)
})

it('does not label an extended district listing as a checked application deadline', () => {
  const [job] = districtPosts([{ ...row, notice_end: '2027-02-01' }], last_date)
  expect(job).toMatchObject({ verified: false, end: '', kind: 'district', apply: '' })
})
