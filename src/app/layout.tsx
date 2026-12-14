import type { Metadata } from 'next'
import 'react-notion-x/src/styles.css'
import './globals.css'
import RouteTransitionProvider from '@/components/RouteTransitionProvider'
import AnalyticsScripts from '@/components/AnalyticsScripts'
import { getSiteData } from '@/lib/notion'

export const metadata: Metadata = {
  title: '剑仙 · 修道之初，谁不想当剑仙',
  description: '个人技术与随笔空间 — Notion 驱动博客',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_LINK ||
      process.env.SITE_URL ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'http://localhost:3000'
  )
}

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  const { config } = await getSiteData()

  return (
    <html lang="zh-CN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Zhi+Mang+Xing&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased overflow-x-hidden">
        <RouteTransitionProvider>{children}</RouteTransitionProvider>
        <AnalyticsScripts analytics={config.analytics} />
      </body>
    </html>
  )
}
