'use client'

import { useEffect, useRef } from 'react'
import { MessageSquare } from 'lucide-react'
import type { CommentConfig } from '@/lib/notion'
import type { WorldMood } from './CinemaWorld'

interface CommentSectionProps {
  comments: CommentConfig
  mood: WorldMood
  pageId: string
  pageTitle: string
}

export default function CommentSection({
  comments,
  mood,
  pageId,
  pageTitle
}: CommentSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const isDark = mood === 'dusk'

  const activeProvider = comments.twikooEnvId
    ? 'twikoo'
    : comments.giscusRepo && comments.giscusRepoId && comments.giscusCategoryId
      ? 'giscus'
      : comments.walineServerUrl
        ? 'waline'
        : comments.utterancesRepo
          ? 'utterances'
          : comments.artalkServer
            ? 'artalk'
            : comments.gitalkRepo && comments.gitalkClientId
              ? 'gitalk'
              : comments.valineAppId && comments.valineAppKey
                ? 'valine'
                : comments.cusdisAppId
                  ? 'cusdis'
                  : null

  useEffect(() => {
    const el = containerRef.current
    if (!el || !activeProvider) return
    el.innerHTML = ''

    if (activeProvider === 'giscus') {
      const giscusOrigin = (comments.giscusHost || 'https://giscus.app').replace(/\/+$/, '')
      const script = document.createElement('script')
      script.src = `${giscusOrigin}/client.js`
      script.async = true
      script.crossOrigin = 'anonymous'
      script.setAttribute('data-repo', comments.giscusRepo)
      script.setAttribute('data-repo-id', comments.giscusRepoId)
      if (comments.giscusCategory) {
        script.setAttribute('data-category', comments.giscusCategory)
      }
      script.setAttribute('data-category-id', comments.giscusCategoryId)
      script.setAttribute('data-mapping', comments.giscusMapping || 'pathname')
      script.setAttribute('data-strict', '0')
      script.setAttribute('data-reactions-enabled', '1')
      script.setAttribute('data-emit-metadata', '0')
      script.setAttribute('data-input-position', 'bottom')
      script.setAttribute('data-theme', isDark ? 'transparent_dark' : 'light')
      script.setAttribute('data-lang', comments.giscusLang || 'zh-CN')
      script.setAttribute('data-loading', 'lazy')
      el.appendChild(script)
      return
    }

    if (activeProvider === 'utterances') {
      const script = document.createElement('script')
      script.src = 'https://utteranc.es/client.js'
      script.async = true
      script.crossOrigin = 'anonymous'
      script.setAttribute('repo', comments.utterancesRepo)
      script.setAttribute('issue-term', 'pathname')
      script.setAttribute('theme', isDark ? 'github-dark' : 'github-light')
      el.appendChild(script)
      return
    }

    if (activeProvider === 'twikoo') {
      const mount = document.createElement('div')
      mount.id = 'tcomment'
      el.appendChild(mount)

      const initTwikoo = () => {
        const tw = (window as any).twikoo
        if (tw?.init) {
          tw.init({
            envId: comments.twikooEnvId,
            el: '#tcomment',
            lang: 'zh-CN'
          })
        }
      }

      if ((window as any).twikoo) {
        initTwikoo()
      } else {
        const script = document.createElement('script')
        script.src =
          comments.twikooCdnUrl ||
          'https://s4.zstatic.net/npm/twikoo@1.7.9/dist/twikoo.min.js'
        script.async = true
        script.onload = initTwikoo
        el.appendChild(script)
      }
      return
    }

    if (activeProvider === 'waline') {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/@waline/client@v3/dist/waline.css'
      el.appendChild(link)

      const mount = document.createElement('div')
      mount.id = 'waline-mount'
      el.appendChild(mount)

      const script = document.createElement('script')
      script.type = 'module'
      script.textContent = `
        import { init } from 'https://unpkg.com/@waline/client@v3/dist/waline.js';
        init({
          el: '#waline-mount',
          serverURL: ${JSON.stringify(comments.walineServerUrl)},
          dark: ${isDark ? 'true' : 'false'},
          lang: 'zh-CN'
        });
      `
      el.appendChild(script)
      return
    }

    if (activeProvider === 'artalk') {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href =
        comments.artalkCss ||
        'https://cdnjs.cloudflare.com/ajax/libs/artalk/2.5.5/Artalk.css'
      el.appendChild(link)

      const mount = document.createElement('div')
      mount.id = 'artalk-mount'
      el.appendChild(mount)

      const initArtalk = () => {
        const Artalk = (window as any).Artalk
        if (Artalk?.init) {
          Artalk.init({
            el: '#artalk-mount',
            server: comments.artalkServer,
            pageKey: window.location.pathname,
            pageTitle,
            darkMode: isDark
          })
        }
      }

      if ((window as any).Artalk) {
        initArtalk()
      } else {
        const script = document.createElement('script')
        script.src =
          comments.artalkJs ||
          'https://cdnjs.cloudflare.com/ajax/libs/artalk/2.5.5/Artalk.js'
        script.async = true
        script.onload = initArtalk
        el.appendChild(script)
      }
      return
    }

    if (activeProvider === 'gitalk') {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = 'https://cdn.jsdelivr.net/npm/gitalk@1/dist/gitalk.css'
      el.appendChild(link)

      const mount = document.createElement('div')
      mount.id = 'gitalk-container'
      el.appendChild(mount)

      const initGitalk = () => {
        const Gitalk = (window as any).Gitalk
        if (Gitalk) {
          const gitalk = new Gitalk({
            clientID: comments.gitalkClientId,
            clientSecret: comments.gitalkClientSecret,
            repo: comments.gitalkRepo,
            owner: comments.gitalkOwner,
            admin: (comments.gitalkAdmin || comments.gitalkOwner)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            id: pageId.slice(0, 50),
            distractionFreeMode: false
          })
          gitalk.render('gitalk-container')
        }
      }

      if ((window as any).Gitalk) {
        initGitalk()
      } else {
        const script = document.createElement('script')
        script.src = 'https://cdn.jsdelivr.net/npm/gitalk@1/dist/gitalk.min.js'
        script.async = true
        script.onload = initGitalk
        el.appendChild(script)
      }
      return
    }

    if (activeProvider === 'valine') {
      const mount = document.createElement('div')
      mount.id = 'vcomments'
      el.appendChild(mount)

      const initValine = () => {
        const Valine = (window as any).Valine
        if (Valine) {
          new Valine({
            el: '#vcomments',
            appId: comments.valineAppId,
            appKey: comments.valineAppKey,
            serverURLs: comments.valineServerUrls || undefined,
            placeholder: comments.valinePlaceholder || '抢个沙发吧~'
          })
        }
      }

      if ((window as any).Valine) {
        initValine()
      } else {
        const script = document.createElement('script')
        script.src = 'https://unpkg.com/valine@1.5.1/dist/Valine.min.js'
        script.async = true
        script.onload = initValine
        el.appendChild(script)
      }
      return
    }

    if (activeProvider === 'cusdis') {
      const mount = document.createElement('div')
      mount.id = 'cusdis_thread'
      mount.setAttribute('data-host', comments.cusdisHost || 'https://cusdis.com')
      mount.setAttribute('data-app-id', comments.cusdisAppId)
      mount.setAttribute('data-page-id', pageId)
      mount.setAttribute('data-page-url', window.location.href)
      mount.setAttribute('data-page-title', pageTitle)
      mount.setAttribute('data-theme', isDark ? 'dark' : 'light')
      el.appendChild(mount)

      const script = document.createElement('script')
      script.src = `${comments.cusdisHost || 'https://cusdis.com'}/js/cusdis.es.js`
      script.async = true
      script.defer = true
      el.appendChild(script)
    }
  }, [activeProvider, comments, isDark, pageId, pageTitle])

  const loadedCount = comments.loadedNotionConfigKeys?.length ?? 0

  return (
    <section
      className="mt-14 pt-10"
      style={{ borderTop: '1px solid var(--rule)' }}
      aria-label="评论区"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <h2
            className="font-print font-bold text-lg tracking-[0.12em]"
            style={{ color: 'var(--ink-strong)' }}
          >
            论道留言
          </h2>
        </div>
        {activeProvider && (
          <span
            className="text-[11px] font-mono uppercase tracking-[0.16em] opacity-60"
            style={{ color: 'var(--muted)' }}
          >
            {activeProvider}
          </span>
        )}
      </div>

      {activeProvider ? (
        <div ref={containerRef} className="min-h-[120px]" />
      ) : (
        <div
          className="rounded-2xl p-5 text-xs leading-relaxed space-y-1.5"
          style={{
            border: '1px dashed var(--rule-strong)',
            color: 'var(--muted)'
          }}
        >
          <p className="font-print font-semibold" style={{ color: 'var(--ink-strong)' }}>
            未检测到评论系统配置（已从 Notion CONFIG 读取 {loadedCount} 项启用配置，均不含评论参数）
          </p>
          <p>
            如果你此前是在 Vercel 后台环境变量里配置的评论（本地 <code className="font-mono">.env.local</code> 不会自动同步 Vercel 云端变量），可以在项目根目录执行{' '}
            <code className="font-mono">vercel env pull .env.local</code>，或将评论项填入 Notion{' '}
            <code className="font-mono">CONFIG</code> 并勾选启用（支持 Twikoo / Giscus / Waline / Utterances / Artalk / Gitalk / Valine / Cusdis）。
          </p>
        </div>
      )}
    </section>
  )
}
