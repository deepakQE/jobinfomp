import { readPosts } from '@/lib/jobs'

export async function GET() {
  const ok = (await readPosts(undefined, 1)) !== null
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } })
}
