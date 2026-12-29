import { mkdir, writeFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'

const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!key) throw new Error('Backup requires a server-only SUPABASE_SERVICE_ROLE_KEY. No file written.')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, { auth: { persistSession: false } })
const rows = []
let total
do {
  const { data, count, error } = await db.from('job_posts').select('*', { count: 'exact' })
    .order('slug').range(rows.length, rows.length + 499)
  if (error) throw error
  total ??= count
  if (!data.length || count !== total) throw new Error('Empty or changing table. Backup cancelled.')
  rows.push(...data)
} while (rows.length < total)
if (new Set(rows.map(row => row.slug)).size !== total) throw new Error('Incomplete backup.')
await mkdir('backups', { recursive: true })
const path = 'backups/job_posts-' + Date.now() + '.json'
await writeFile(path, JSON.stringify(rows), { flag: 'wx', mode: 0o600 })
console.log(rows.length, 'records saved to', path)
