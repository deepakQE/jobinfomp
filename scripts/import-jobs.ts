import fs from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { changedFields, matchJob, nonNullFields, slugify } from './job-import-logic.ts';

type Row = Record<string, unknown>;
const root = process.cwd();
const dataDir = path.join(root, 'data');
const backupDir = path.join(root, 'backups');
const apply = process.argv.includes('--apply');
const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = apply ? process.env.SUPABASE_SERVICE_ROLE_KEY : (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

if (!url || !key) throw new Error('Set Supabase URL and a key locally. --apply requires SUPABASE_SERVICE_ROLE_KEY.');

function mapRecord(record: Row): Row {
  const dates = [['Posted', record.posted_date], ['Application starts', record.start_date], ['Last date', record.last_date], ['Correction last date', record.correction_last_date], ['Exam date', record.exam_date], ['Exam end date', record.exam_end_date]].filter(([, value]) => value).map(([label, date]) => ({ label, date, note: record.last_date_note || undefined }));
  const type = { job: 'latest-job', admit_card: 'admit-card', answer_key: 'answer-key', exam_update: 'exam-update' }[String(record.post_type)] || record.post_type;
  const vacancy = String(record.vacancies || '').replace(/,/g, '').match(/\d+/)?.[0];
  return nonNullFields({
    slug: slugify(record.title), title: record.title, category: String(record.category || '').toLowerCase(), post_type: type,
    short_summary: record.summary, application_deadline: record.last_date, notification_date: record.posted_date, created_at: `${record.posted_date}T00:00:00.000Z`,
    total_vacancy: vacancy ? Number(vacancy) : null, is_published: true, eligibility: record.eligibility,
    application_fee_text: record.fee, official_link: record.official_url, important_dates: JSON.stringify(dates), organization: record.organization,
  });
}

async function loadIncoming() {
  const files = (await fs.readdir(dataDir)).filter((file) => file.startsWith('job-posts-') && file.endsWith('.json'));
  return (await Promise.all(files.map(async (file) => JSON.parse(await fs.readFile(path.join(dataDir, file), 'utf8'))))).flat().map(mapRecord);
}

async function backup(rows: Row[]) {
  await fs.mkdir(backupDir, { recursive: true });
  const filename = path.join(backupDir, `job_posts-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  await fs.writeFile(filename, JSON.stringify(rows, null, 2));
  return filename;
}

const client = createClient(url, key, { auth: { persistSession: false } });
const incoming = await loadIncoming();
const { data: storedData, error: readError } = await client.from('job_posts').select('*');
if (readError) throw new Error(`Read failed: ${readError.message}`);
const stored = (storedData || []) as Row[];
const knownColumns = new Set(Object.keys(stored[0] || {
  slug: true, title: true, category: true, post_type: true, short_summary: true, application_deadline: true,
  created_at: true, total_vacancy: true, is_published: true, eligibility: true, application_fee_text: true,
  official_link: true, important_dates: true,
}));
const writeRow = (row: Row) => Object.fromEntries(Object.entries(row).filter(([key]) => knownColumns.has(key)));
const plan = incoming.map((row) => {
  const match = matchJob(row, stored);
  const writableRow = writeRow(row);
  if (!match.row) return { action: 'INSERT', reason: match.reason, row, fields: Object.keys(writableRow) };
  const fields = changedFields(writableRow, match.row);
  return fields.length ? { action: 'UPDATE', reason: match.reason, row: writableRow, fields } : { action: 'SKIP', reason: 'no non-null changes', row: writableRow, fields: [] };
});
console.table(plan.map(({ action, reason, row, fields }) => ({ action, title: row.title, fields: fields.join(', '), reason })));

if (!apply) {
  console.log('Dry-run only. Re-run with --apply to write after reviewing this table.');
  process.exit(0);
}

const backupPath = await backup(stored);
console.log(`Backup created: ${backupPath}`);
for (const item of plan) {
  if (item.action === 'SKIP') continue;
  const { error } = await client.from('job_posts').upsert(writeRow(item.row), { onConflict: 'slug' });
  if (error) throw new Error(`Write failed for ${item.row.title}: ${error.message}`);
}
console.log(`Applied ${plan.filter((item) => item.action !== 'SKIP').length} changes.`);
