import type { MetadataRoute } from 'next'
import { directory, SITE } from '@/lib/jobs'
import { archived } from '@/lib/post'

export const revalidate = 300
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { jobs } = await directory()
  return ['', '/about', '/privacy', '/contact', ...jobs.filter(j => !archived(j)).map(j => '/jobs/' + j.slug)]
    .map(path => ({ url: SITE + path }))
}
