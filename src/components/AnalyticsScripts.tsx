'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Script from 'next/script'
import type { AnalyticsConfig } from '@/lib/notion'

interface AnalyticsScriptsProps {
  analytics: AnalyticsConfig
}

export default function AnalyticsScripts({ analytics }: AnalyticsScriptsProps) {
  const pathname = usePathname()
  const { baiduId, googleId, clarityId, umamiId, umamiHost, cfBeaconToken } = analytics

  useEffect(() => {
    if (!pathname) return
    if (baiduId && typeof window !== 'undefined') {
      const w = window as unknown as { _hmt?: unknown[][] }
      w._hmt = w._hmt || []
      w._hmt.push(['_trackPageview', pathname])
    }
    if (googleId && typeof window !== 'undefined') {
      const w = window as unknown as { gtag?: (...args: unknown[]) => void }
      w.gtag?.('config', googleId, { page_path: pathname })
    }
  }, [pathname, baiduId, googleId])

  return (
    <>
      {baiduId && (
        <Script
          id="baidu-tongji"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              var _hmt = _hmt || [];
              (function() {
                var hm = document.createElement("script");
                hm.src = "https://hm.baidu.com/hm.js?${encodeURIComponent(baiduId)}";
                var s = document.getElementsByTagName("script")[0];
                s.parentNode.insertBefore(hm, s);
              })();
            `
          }}
        />
      )}

      {googleId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(googleId)}`}
            strategy="afterInteractive"
          />
          <Script
            id="google-analytics"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', ${JSON.stringify(googleId)}, { page_path: window.location.pathname });
              `
            }}
          />
        </>
      )}

      {clarityId && (
        <Script
          id="ms-clarity"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", ${JSON.stringify(clarityId)});
            `
          }}
        />
      )}

      {umamiId && umamiHost && (
        <Script
          src={umamiHost}
          data-website-id={umamiId}
          strategy="afterInteractive"
        />
      )}

      {cfBeaconToken && (
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon={JSON.stringify({ token: cfBeaconToken })}
          strategy="afterInteractive"
        />
      )}
    </>
  )
}
