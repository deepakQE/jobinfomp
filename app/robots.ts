import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/jobs'
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: '*', allow: '/' }, sitemap: `${SITE}/sitemap.xml` } }
