import type { Metadata } from 'next'
import 'react-notion-x/src/styles.css'
import './globals.css'
import RouteTransitionProvider from '@/components/RouteTransitionProvider'
import AnalyticsScripts from '@/components/AnalyticsScripts'
import { getSiteData } from '@/lib/notion'
import { getSiteBaseUrl } from '@/lib/notionMarkdown'

export const metadata: Metadata = {
  title: '剑仙 · 修道之初，谁不想当剑仙',
  description: '个人技术与随笔空间 — Notion 驱动博客',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_LINK ||
      process.env.SITE_URL ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'https://www.fireline.fun'
  ),
  alternates: {
    types: {
      'text/markdown': '/index.md',
      'application/rss+xml': '/rss.xml'
    }
  }
}

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  const siteData = await getSiteData()
  const { config } = siteData
  const baseUrl = getSiteBaseUrl(siteData)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: config.title || '剑仙',
        url: baseUrl,
        description: config.bio || config.description || '修道之初，谁不想当剑仙 — 安全研究、AI Agent 与开源工程博客。',
        inLanguage: 'zh-CN'
      },
      {
        '@type': 'Person',
        name: config.title || '剑仙',
        url: baseUrl,
        sameAs: [config.github, config.social.xUrl].filter(Boolean)
      }
    ]
  }

  return (
    <html lang="zh-CN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Zhi+Mang+Xing&display=swap"
          rel="stylesheet"
        />
        <link rel="alternate" type="text/markdown" href="/index.md" title="Markdown" />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLMs.txt" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="antialiased overflow-x-hidden">
        <RouteTransitionProvider>{children}</RouteTransitionProvider>
        <AnalyticsScripts analytics={config.analytics} />
      </body>
    </html>
  )
}
