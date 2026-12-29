import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('reads both publication schemas and distinguishes an outage from an empty list', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.test')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test')
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json([{ slug: 'one', title: 'First', organization: 'Board' }]))
    .mockResolvedValueOnce(Response.json({ code: '42703' }, { status: 400 }))
    .mockResolvedValueOnce(Response.json([{ slug: 'two', title: 'Second', org: 'Board' }]))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json({ code: '503' }, { status: 503 }))
  vi.stubGlobal('fetch', request)
  const { readPosts } = await import('../lib/jobs')
  expect(await readPosts('one')).toMatchObject([{ slug: 'one', org: 'Board' }])
  expect(await readPosts('two')).toMatchObject([{ slug: 'two', org: 'Board' }])
  expect(String(request.mock.calls[0][0])).toContain('is_published=eq.true')
  expect(String(request.mock.calls[2][0])).toContain('status=eq.published')
  expect(await readPosts('missing')).toEqual([])
  expect(await readPosts()).toBeNull()
})
