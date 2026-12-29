/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true
  },
  transpilePackages: ['three'],
  async redirects() {
    return [
      {
        source: '/article/:slug',
        destination: '/post/:slug',
        permanent: true
      },
      {
        source: '/zh-CN/article/:slug',
        destination: '/post/:slug',
        permanent: true
      },
      {
        source: '/about',
        destination: '/post/about',
        permanent: true
      },
      {
        source: '/links',
        destination: '/post/links',
        permanent: true
      },
      {
        source: '/:id([0-9a-fA-F]{32})',
        destination: '/post/:id',
        permanent: true
      },
      {
        source: '/archive',
        destination: '/',
        permanent: true
      },
      {
        source: '/archive/:path*',
        destination: '/',
        permanent: true
      },
      {
        source: '/tag',
        destination: '/',
        permanent: true
      },
      {
        source: '/tag/:path*',
        destination: '/',
        permanent: true
      },
      {
        source: '/category',
        destination: '/',
        permanent: true
      },
      {
        source: '/category/:path*',
        destination: '/',
        permanent: true
      },
      {
        source: '/page/:path*',
        destination: '/',
        permanent: true
      },
      {
        source: '/search',
        destination: '/',
        permanent: true
      },
      {
        source: '/zh-CN',
        destination: '/',
        permanent: true
      },
      {
        source: '/zh-CN/:path*',
        destination: '/',
        permanent: true
      }
    ]
  }
}

export default nextConfig
