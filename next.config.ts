import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: '/job/:slug', destination: '/jobs/:slug', permanent: true },
      { source: '/category/:cat', destination: '/?cat=:cat', permanent: true },
      { source: '/type/:type', destination: '/?type=:type', permanent: true },
      { source: '/saved', destination: '/?saved=1', permanent: true },
      { source: '/search', destination: '/', permanent: true },
    ]
  },
}
export default config
