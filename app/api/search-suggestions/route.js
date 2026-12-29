import { archived } from '@/lib/post'
import { directory } from '@/lib/jobs'

export async function GET(request) {
  const q = new URL(request.url).searchParams.get('q')?.trim().slice(0, 80).toLowerCase()
  if (!q || q.length < 2) return Response.json([])
  const { jobs } = await directory()
  return Response.json(jobs.filter(j => !archived(j) && j.title.toLowerCase().includes(q)).slice(0, 6)
    .map(({ slug, title, category }) => ({ slug, title, category })))
}
