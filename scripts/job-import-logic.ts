export type IncomingJob = Record<string, unknown>;
export type StoredJob = Record<string, unknown> & { slug?: string; title?: string; organization?: string };

export function normalize(value: unknown) {
  return String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function slugify(title: unknown) {
  return normalize(title).replace(/ /g, '-').slice(0, 110);
}

export function matchJob(incoming: IncomingJob, stored: StoredJob[]) {
  const slug = slugify(incoming.title);
  const bySlug = stored.find((row) => row.slug === slug);
  if (bySlug) return { row: bySlug, reason: 'matched by slug' };
  const title = normalize(incoming.title);
  const organization = normalize(incoming.organization);
  const byFallback = stored.find((row) => normalize(row.title) === title && normalize(row.organization) === organization);
  return byFallback ? { row: byFallback, reason: 'matched by normalized title + organization' } : { row: null, reason: 'no matching slug or title + organization' };
}

export function isOldJob(row: StoredJob, today = new Date()) {
  const posted = new Date(String(row.posted_date || row.notification_date || row.published_at || row.publish_date || ''));
  if (Number.isNaN(posted.getTime())) return false;
  const lastDate = row.last_date || row.application_deadline;
  const deadlinePassed = !lastDate || new Date(String(lastDate)) < today;
  const cutoff = new Date(today);
  cutoff.setMonth(cutoff.getMonth() - 6);
  return posted < cutoff && deadlinePassed;
}

export function nonNullFields(row: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null && value !== undefined && value !== ''));
}

export function changedFields(incoming: Record<string, unknown>, stored: StoredJob) {
  return Object.keys(nonNullFields(incoming)).filter((key) => String(stored[key] ?? '') !== String(incoming[key] ?? ''));
}
