import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: '/admit-card-updates', destination: '/?type=admit-card', permanent: true },
      { source: '/answer-key-updates', destination: '/?type=answer-key', permanent: true },
      { source: '/result-updates', destination: '/?type=result', permanent: true },
      { source: '/railway-jobs', destination: '/?q=railway', permanent: true },
      { source: '/rrb-technician-vacancy', destination: '/?q=technician', permanent: true },
      { source: '/syllabus', destination: '/?q=syllabus', permanent: true },
      { source: '/job/:slug', destination: '/jobs/:slug', permanent: true },
      { source: '/category/:cat', destination: '/?cat=:cat', permanent: true },
      { source: '/type/:type', destination: '/?type=:type', permanent: true },
      { source: '/saved', destination: '/?saved=1', permanent: true },
      { source: '/search', destination: '/', permanent: true },
    ]
  },
}
export default config
