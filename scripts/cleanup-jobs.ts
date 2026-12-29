import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { createClient } from '@supabase/supabase-js';
import { isOldJob } from './job-import-logic.ts';

const archive = process.argv.includes('--archive');
const purge = process.argv.includes('--purge');
const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = (archive || purge) ? process.env.SUPABASE_SERVICE_ROLE_KEY : (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
if (!url || !key) throw new Error('Set Supabase URL and a key locally. --archive/--purge requires SUPABASE_SERVICE_ROLE_KEY.');
if (archive && purge) throw new Error('Choose only one of --archive or --purge.');

const client = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await client.from('job_posts').select('*');
if (error) throw new Error(`Read failed: ${error.message}`);
const oldRows = (data || []).filter((row) => isOldJob(row));
console.table(oldRows.map((row) => ({ slug: row.slug, title: row.title, posted: row.posted_date || row.notification_date || row.published_at || row.publish_date, lastDate: row.last_date || row.application_deadline || '' })));
if (!oldRows.length) { console.log('No rows match the old-data rule.'); process.exit(0); }
if (!archive && !purge) { console.log('Dry-run only. Use --archive or --purge after reviewing the table.'); process.exit(0); }

const backupDir = path.join(process.cwd(), 'backups');
await fs.mkdir(backupDir, { recursive: true });
const backupPath = path.join(backupDir, `job_posts-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
await fs.writeFile(backupPath, JSON.stringify(data || [], null, 2));
console.log(`Backup created: ${backupPath}`);

if (archive) {
  const sample = data?.[0] || {};
  let archiveColumn: string | null = null;
  let archiveValue: string | boolean = false;
  if ('status' in sample) { archiveColumn = 'status'; archiveValue = 'archived'; }
  else if ('is_active' in sample) archiveColumn = 'is_active';
  else if ('is_published' in sample) archiveColumn = 'is_published';
  else if ('published' in sample) archiveColumn = 'published';
  if (!archiveColumn) throw new Error('No existing archive-compatible column found. No rows changed; rely on the app Archive filter.');
  for (const row of oldRows) {
    const result = await client.from('job_posts').update({ [archiveColumn]: archiveValue }).eq('slug', row.slug);
    if (result.error) throw new Error(`Archive failed for ${row.slug}: ${result.error.message}`);
  }
  console.log(`Archived ${oldRows.length} rows using ${archiveColumn}.`);
}

if (purge) {
  const rl = readline.createInterface({ input, output });
  const answer = await rl.question('Type YES to permanently delete only these listed rows: ');
  rl.close();
  if (answer !== 'YES') { console.log('Cancelled. No rows changed.'); process.exit(0); }
  for (const row of oldRows) {
    const result = await client.from('job_posts').delete().eq('slug', row.slug);
    if (result.error) throw new Error(`Purge failed for ${row.slug}: ${result.error.message}`);
  }
  console.log(`Purged ${oldRows.length} rows.`);
}