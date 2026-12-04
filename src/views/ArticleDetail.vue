<template>
  <div class="article-detail-page">
    <!-- Article Found -->
    <div class="article-doc-page" v-if="article">
    <!-- 左侧：文章树 -->
    <aside class="doc-sidebar" aria-label="文章导航">
      <div class="doc-sidebar-inner">
        <div class="doc-search">
          <input
            ref="filterInput"
            v-model="sidebarFilter"
            type="search"
            class="doc-search-input"
            placeholder="筛选文章…"
            aria-label="筛选导航"
            autocomplete="off"
          />
          <kbd class="doc-search-kbd" aria-hidden="true">/</kbd>
        </div>

        <nav class="doc-tree">
          <router-link to="/" class="doc-tree-home">首页</router-link>

          <details
            v-for="group in filteredGroups"
            :key="group.name"
            class="doc-tree-group"
            :open="isGroupOpen(group)"
            @toggle="onGroupToggle(group, $event)"
          >
            <summary :class="{ 'is-active': group.articles.some(item => item.id === article?.id) }">
              <span class="doc-tree-name">{{ group.name }}</span>
              <ChevronRight class="doc-tree-caret" :size="14" :stroke-width="2" aria-hidden="true" />
            </summary>
            <ul>
              <li v-for="item in group.articles" :key="item.id">
                <router-link
                  :to="`/article/${item.id}`"
                  class="doc-tree-link"
                  :class="{ 'is-current': item.id === article.id }"
                  :aria-current="item.id === article.id ? 'page' : undefined"
                >
                  {{ item.title }}
                </router-link>
              </li>
            </ul>
          </details>
        </nav>
      </div>
    </aside>

    <!-- 中间：正文 -->
    <main class="doc-main vt-content">
      <div class="doc-main-inner">
        <nav class="doc-breadcrumb" aria-label="面包屑">
          <router-link to="/">首页</router-link>
          <span class="doc-crumb-sep" aria-hidden="true">/</span>
          <span class="doc-crumb-current">{{ article.category || '文章' }}</span>
          <span class="doc-crumb-sep" aria-hidden="true">/</span>
          <span class="doc-crumb-current doc-crumb-title">{{ article.title }}</span>
        </nav>

        <header class="doc-header">
          <h1 class="doc-title">{{ article.title }}</h1>
          <p v-if="showSummary" class="doc-summary">{{ article.summary }}</p>
        </header>

        <div class="doc-meta">
          <time :datetime="article.createdAt">{{ formatDate(article.createdAt) }}</time>
          <span v-if="article.category" class="doc-cat">{{ article.category }}</span>
          <button class="doc-share" type="button" aria-label="分享" title="分享" @click="shareArticle">
            <Share2 :size="15" />
            分享
          </button>
        </div>

        <!-- 移动端目录 -->
        <div v-if="tocEntries.length" class="doc-mobile-toc">
          <select
            class="doc-mobile-toc-select"
            :value="activeHeadingId"
            aria-label="本页目录"
            @change="onMobileTocChange"
          >
            <option value="">本页目录</option>
            <option v-for="entry in tocEntries" :key="entry.id" :value="entry.id">
              {{ entry.level === 3 ? '　' : '' }}{{ entry.text }}
            </option>
          </select>
        </div>

        <article class="article-content" v-html="renderedContent"></article>

        <!-- 上/下一篇 -->
        <nav v-if="prevArticle || nextArticle" class="article-nav" aria-label="文章导航">
          <router-link
            v-if="prevArticle"
            :to="`/article/${prevArticle.id}`"
            class="article-nav-link prev"
          >
            <span class="article-nav-label">
              <ChevronLeft :size="14" />
              上一篇
            </span>
            <span class="article-nav-title">{{ prevArticle.title }}</span>
          </router-link>
          <span v-else class="article-nav-empty" aria-hidden="true"></span>

          <router-link
            v-if="nextArticle"
            :to="`/article/${nextArticle.id}`"
            class="article-nav-link next"
          >
            <span class="article-nav-label">
              下一篇
              <ChevronRight :size="14" />
            </span>
            <span class="article-nav-title">{{ nextArticle.title }}</span>
          </router-link>
          <span v-else class="article-nav-empty" aria-hidden="true"></span>
        </nav>
      </div>
    </main>

    <!-- 右侧：本页目录 -->
    <aside v-if="tocEntries.length" class="doc-toc" aria-label="本页目录">
      <div class="doc-toc-inner">
        <h2 class="doc-toc-title">本页目录</h2>
        <nav class="doc-toc-nav" ref="tocNavRef">
          <svg class="doc-toc-rail-svg" aria-hidden="true">
            <path
              ref="tocRailPath"
              class="doc-toc-rail-active"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
          <ul class="doc-toc-list">
            <li v-for="(entry, index) in tocEntries" :key="entry.id">
              <a
                :href="`#${entry.id}`"
                class="doc-toc-link"
                :class="{ 'is-active': entry.id === activeHeadingId, 'is-sub': entry.level === 3 }"
                :aria-current="entry.id === activeHeadingId ? 'true' : undefined"
                @click.prevent="scrollToHeading(entry.id)"
              >
                <span class="doc-toc-text">{{ entry.text }}</span>
                <span class="doc-toc-text doc-toc-text-bold" aria-hidden="true">{{ entry.text }}</span>
              </a>
              <svg
                v-if="entry.level === 2 && tocEntries[index + 1]?.level === 3"
                class="doc-toc-elbow"
                viewBox="0 0 16 8"
                preserveAspectRatio="none"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                vector-effect="non-scaling-stroke"
              >
                <path d="M0 0 C0 4 16 4 16 8" />
              </svg>
              <svg
                v-else-if="entry.level === 3 && tocEntries[index + 1] && tocEntries[index + 1].level !== 3"
                class="doc-toc-elbow"
                viewBox="0 0 16 8"
                preserveAspectRatio="none"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                vector-effect="non-scaling-stroke"
              >
                <path d="M16 0 C16 4 0 4 0 8" />
              </svg>
            </li>
          </ul>
        </nav>
      </div>
    </aside>
  </div>

  <!-- Loading -->
  <div v-else-if="articleLoading" class="not-found vt-content">
    <div class="container">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>
  </div>

  <!-- Not Found -->
  <div v-else class="not-found vt-content">
    <div class="container">
      <FileQuestion :size="64" />
      <h2>文章不存在</h2>
      <p>该文章可能已被删除或移除</p>
      <router-link to="/articles" class="back-btn">
        <ArrowLeft :size="18" />
        返回文章列表
      </router-link>
    </div>
  </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { Share2, FileQuestion, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'
import 'highlight.js/styles/github-dark.css'
import { useBlogStore } from '@/store'
import type { Article } from '@/types'

const route = useRoute()
const blogStore = useBlogStore()

// 文章详情：先用本地缓存立即渲染，再静默拉取后端详情，避免切换文章时闪加载页
const initialArticle = blogStore.getArticleById(route.params.id as string) || null
const article = ref<Article | null>(initialArticle)
const articleLoading = ref(!initialArticle)

const loadArticle = async (id: string) => {
  const cached = blogStore.getArticleById(id) || null
  if (cached) {
    article.value = cached
    articleLoading.value = false
  } else {
    articleLoading.value = true
  }
  try {
    const detail = await blogStore.fetchArticleDetail(id)
    article.value = detail || article.value || cached
  } catch (e) {
    console.warn('[ArticleDetail] 获取文章详情失败，使用本地数据', e)
    if (!article.value) article.value = cached
  } finally {
    articleLoading.value = false
  }
}

// ============ 左侧文章树 ============
const sidebarFilter = ref('')
const filterInput = ref<HTMLInputElement | null>(null)

// 分组默认收起，只展开当前文章所在分组（参考 nimbus 侧栏）
const openGroups = ref<Record<string, boolean>>({})

const isGroupOpen = (group: { name: string }) =>
  sidebarFilter.value.trim() !== '' || openGroups.value[group.name] === true

const onGroupToggle = (group: { name: string }, event: Event) => {
  if (sidebarFilter.value.trim()) return
  openGroups.value[group.name] = (event.target as HTMLDetailsElement).open
}

watch(article, (current) => {
  if (current) openGroups.value[current.category || '未分类'] = true
})

// 按分类分组；当前文章不在列表里时补在最前，保证导航可见
const groupedArticles = computed(() => {
  const list = [...blogStore.allArticles]
  const current = article.value
  if (current && !list.some(item => item.id === current.id)) {
    list.unshift(current)
  }
  const map = new Map<string, Article[]>()
  for (const item of list) {
    const group = item.category || '未分类'
    const bucket = map.get(group)
    if (bucket) bucket.push(item)
    else map.set(group, [item])
  }
  return Array.from(map, ([name, articles]) => ({ name, articles }))
})

const filteredGroups = computed(() => {
  const keyword = sidebarFilter.value.trim().toLowerCase()
  if (!keyword) return groupedArticles.value
  return groupedArticles.value
    .map(group => ({
      ...group,
      articles: group.articles.filter(item => item.title.toLowerCase().includes(keyword)),
    }))
    .filter(group => group.articles.length > 0)
})

// ============ 正文渲染与目录 ============
const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight: function (str, lang) {
    let code = str
    if (lang && hljs.getLanguage(lang)) {
      try {
        code = hljs.highlight(str, { language: lang, ignoreIllegals: true }).value
      } catch (e) {
        console.error(e)
      }
    } else {
      code = md.utils.escapeHtml(str)
    }

    const lines = code.split('\n')
    const linesCode = lines.map((line, i) => {
      return `<span class="code-line"><span class="line-number">${i + 1}</span><span class="line-content">${line}</span></span>`
    }).join('')

    return `<div class="code-block"><div class="code-header"><span class="code-lang">${lang || 'code'}</span><button class="copy-btn" onclick="copyCode(this)">复制</button></div><pre class="hljs"><code>${linesCode}</code></pre></div>`
  }
})

// 全局复制函数
;(window as any).copyCode = function(btn: HTMLElement) {
  const codeBlock = btn.closest('.code-block')
  const code = codeBlock?.querySelector('code')
  if (code) {
    const text = code.textContent || ''
    navigator.clipboard.writeText(text).then(() => {
      btn.textContent = '已复制'
      setTimeout(() => {
        btn.textContent = '复制'
      }, 2000)
    })
  }
}

interface TocEntry {
  id: string
  text: string
  level: number
}

const slugify = (text: string) =>
  text.toLowerCase().replace(/\s+/g, '-').replace(/[^\w一-龥-]/g, '') || 'section'

const stripInlineMarkup = (text: string) =>
  text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_~`]/g, '')
    .trim()

// 摘要与标题重复时不再展示
const showSummary = computed(() => {
  const current = article.value
  if (!current) return false
  const summary = (current.summary || '').trim()
  const title = (current.title || '').trim()
  return summary.length > 0 && summary !== title
})

// 正文开头常重复一遍标题，渲染前去掉这行 H1
const contentBody = computed(() => {
  const current = article.value
  if (!current) return ''
  const title = (current.title || '').trim()
  return current.content.replace(/^\s*#\s+(.+?)\s*(?:\r?\n|$)/, (match, heading) => {
    return title && String(heading).trim() === title ? '' : match
  })
})

// 一次解析同时生成正文 HTML 与目录，标题 id 保持一致
const doc = computed(() => {
  const tokens = md.parse(contentBody.value, {})
  const toc: TocEntry[] = []
  const usedSlugs = new Map<string, number>()

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    if (token.type !== 'heading_open') continue
    const inline = tokens[i + 1]
    const rawText = (inline?.content || '').trim()
    if (!rawText) continue

    const base = slugify(rawText)
    const count = usedSlugs.get(base) ?? 0
    usedSlugs.set(base, count + 1)
    const id = count === 0 ? base : `${base}-${count}`
    token.attrSet('id', id)

    const level = Number(token.tag.slice(1))
    if (level === 2 || level === 3) {
      toc.push({ id, text: stripInlineMarkup(rawText), level })
    }
  }

  return { html: md.renderer.render(tokens, md.options, {}), toc }
})

const renderedContent = computed(() => doc.value.html)
const tocEntries = computed(() => doc.value.toc)

// ============ 目录高亮 ============
const activeHeadingId = ref('')
let spyRaf = 0

const updateActiveHeading = () => {
  const headings = document.querySelectorAll<HTMLElement>('.article-content :is(h2, h3)[id]')
  if (!headings.length) {
    activeHeadingId.value = ''
    return
  }
  // 滚动到底部时高亮最后一个小节（否则末尾标题永远到不了顶部阈值）
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
    activeHeadingId.value = headings[headings.length - 1].id
    return
  }
  let current = headings[0].id
  for (const heading of headings) {
    if (heading.getBoundingClientRect().top <= 120) {
      current = heading.id
    } else {
      break
    }
  }
  activeHeadingId.value = current
}

const onScroll = () => {
  if (spyRaf) return
  spyRaf = requestAnimationFrame(() => {
    spyRaf = 0
    updateActiveHeading()
  })
}

const scrollToHeading = (id: string) => {
  const el = document.getElementById(id)
  if (!el) return
  const top = el.getBoundingClientRect().top + window.scrollY - 88
  window.scrollTo({ top, behavior: 'smooth' })
  activeHeadingId.value = id
}

const onMobileTocChange = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value
  if (value) scrollToHeading(value)
}

// 与目录中的标题一一对应，列表变化后重新计算高亮
watch(tocEntries, () => {
  nextTick(() => {
    updateActiveHeading()
    updateTocRail()
  })
})

// 本页目录轨道：SVG 路径 + dash 偏移，当前项沿轨道（含弧线）连续滑过，参考 nimbus-docs
const tocNavRef = ref<HTMLElement | null>(null)
const tocRailPath = ref<SVGPathElement | null>(null)
let tocRailSegments: { start: number; end: number }[] = []
let tocRailReady = false
let tocActiveIndex = -1

const SVG_NS = 'http://www.w3.org/2000/svg'

// 用浏览器自身测量弧形长度，避免数值积分误差导致指示条偏移
const measurePathLength = (d: string) => {
  const svg = tocRailPath.value?.ownerSVGElement
  if (!svg) return 0
  let meas = svg.querySelector<SVGPathElement>('.doc-toc-rail-measure')
  if (!meas) {
    meas = document.createElementNS(SVG_NS, 'path')
    meas.setAttribute('class', 'doc-toc-rail-measure')
    meas.setAttribute('fill', 'none')
    meas.setAttribute('stroke', 'none')
    svg.appendChild(meas)
  }
  meas.setAttribute('d', d)
  return meas.getTotalLength()
}

const buildTocRail = (): number => {
  const nav = tocNavRef.value
  const path = tocRailPath.value
  tocRailSegments = []
  if (!nav || !path) return 0

  const links = [...nav.querySelectorAll<HTMLElement>('.doc-toc-link')]
  if (!links.length) {
    path.setAttribute('d', '')
    return 0
  }

  // 坐标取边框中心（2px 轨道），与静态轨道和弧线对齐
  const xs = links.map(link => link.offsetLeft + 1)
  const tops = links.map(link => link.offsetTop)
  const heights = links.map(link => link.offsetHeight)

  let d = `M ${xs[0]} ${tops[0]}`
  let length = 0

  for (let i = 0; i < links.length; i++) {
    const start = length
    const bottom = tops[i] + heights[i]
    d += ` L ${xs[i]} ${bottom}`
    length += heights[i]
    tocRailSegments.push({ start, end: length })

    const next = i + 1
    if (next < links.length) {
      const nx = xs[next]
      const ny = tops[next]
      if (nx !== xs[i]) {
        const midY = (bottom + ny) / 2
        const curve = `C ${xs[i]} ${midY} ${nx} ${midY} ${nx} ${ny}`
        d += ` ${curve}`
        length += measurePathLength(`M ${xs[i]} ${bottom} ${curve}`)
      } else if (ny > bottom) {
        d += ` L ${nx} ${ny}`
        length += ny - bottom
      }
    }
  }

  path.setAttribute('d', d)
  return path.getTotalLength()
}

const updateTocRail = () => {
  const path = tocRailPath.value
  const nav = tocNavRef.value
  if (!path) return

  const previousD = path.getAttribute('d')
  const total = buildTocRail()
  const layoutChanged = previousD !== path.getAttribute('d')
  // 目录整体变化（切换文章、换行重排）时不做滑动动画，直接定位
  if (layoutChanged && tocRailReady) {
    path.removeAttribute('data-ready')
    tocRailReady = false
    tocActiveIndex = -1
  }

  const index = tocEntries.value.findIndex(entry => entry.id === activeHeadingId.value)
  const segment = tocRailSegments[index]
  if (!segment || !total) {
    path.style.opacity = '0'
    return
  }

  path.style.opacity = '1'
  path.setAttribute('stroke-dasharray', `${segment.end - segment.start} ${total}`)
  path.setAttribute('stroke-dashoffset', `${-segment.start}`)

  // 激活项超出可视区时自动滚动目录（参考 nimbus）
  const activeLink = nav?.querySelectorAll<HTMLElement>('.doc-toc-link')[index]
  if (activeLink && index !== tocActiveIndex) {
    tocActiveIndex = index
    const scroller = activeLink.closest<HTMLElement>('.doc-toc-inner')
    if (scroller && scroller.scrollHeight > scroller.clientHeight) {
      const linkRect = activeLink.getBoundingClientRect()
      const scrollerRect = scroller.getBoundingClientRect()
      if (linkRect.top < scrollerRect.top + 8) {
        scroller.scrollBy({ top: linkRect.top - scrollerRect.top - 8, behavior: 'smooth' })
      } else if (linkRect.bottom > scrollerRect.bottom - 8) {
        scroller.scrollBy({ top: linkRect.bottom - scrollerRect.bottom + 8, behavior: 'smooth' })
      }
    }
  }

  if (!tocRailReady) {
    tocRailReady = true
    requestAnimationFrame(() => path.setAttribute('data-ready', 'true'))
  }
}

watch(activeHeadingId, updateTocRail, { flush: 'post' })

const onResize = () => updateTocRail()

// ============ 键盘快捷键：/ 聚焦筛选 ============
const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
  const target = event.target as HTMLElement | null
  const tag = target?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
  event.preventDefault()
  filterInput.value?.focus()
}

// ============ 日期与上一篇/下一篇 ============
const formatDate = (value: string) => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return value
  return `${match[1]}年${Number(match[2])}月${Number(match[3])}日`
}

const prevNextArticles = computed(() => {
  if (!article.value) return { prev: null, next: null }
  return blogStore.getPrevNextArticles(article.value.id)
})

const prevArticle = computed(() => prevNextArticles.value.prev)
const nextArticle = computed(() => prevNextArticles.value.next)

// 分享：支持系统分享面板时直接调起，否则复制链接
const shareArticle = () => {
  if (navigator.share) {
    navigator.share({
      title: article.value?.title,
      text: article.value?.summary,
      url: window.location.href
    })
  } else {
    navigator.clipboard.writeText(window.location.href)
  }
}

onMounted(async () => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)

  await blogStore.fetchCategories(1)
  await blogStore.fetchArticles()

  await loadArticle(route.params.id as string)
  nextTick(updateActiveHeading)
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
  if (spyRaf) cancelAnimationFrame(spyRaf)
})

// 路由变化时重新加载文章并滚动到顶部
watch(() => route.params.id, (newId) => {
  if (newId) {
    window.scrollTo(0, 0)
    activeHeadingId.value = ''
    loadArticle(newId as string).then(() => nextTick(updateActiveHeading))
  }
})
</script>

<style scoped>
.article-doc-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
}

/* ============ 左侧文章树 ============ */
.doc-sidebar {
  display: none;
}

.doc-sidebar-inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 20px 16px 32px;
}

.doc-search {
  position: relative;
  margin-bottom: 12px;
}

.doc-search-input {
  width: 100%;
  padding: 7px 32px 7px 12px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-primary);
  font-family: inherit;
  font-size: 0.875rem;
  color: var(--text-primary);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.doc-search-input::placeholder {
  color: var(--text-tertiary);
}

.doc-search-input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.14);
}

.doc-search-kbd {
  position: absolute;
  top: 50%;
  right: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-secondary);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  color: var(--text-tertiary);
  transform: translateY(-50%);
  pointer-events: none;
}

.doc-tree {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
  min-height: 0;
  scrollbar-width: thin;
}

.doc-tree-home,
.doc-tree-link {
  display: block;
  padding: 4px 12px;
  border-radius: 8px;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--text-secondary);
  transition: background-color 0.15s ease, color 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}

.doc-tree-home {
  font-weight: 500;
  color: var(--text-primary);
}

.doc-tree-group summary {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-primary);
  cursor: pointer;
  list-style: none;
  user-select: none;
  transition: background-color 0.15s ease;
}

.doc-tree-group summary::-webkit-details-marker {
  display: none;
}

.doc-tree-group summary.is-active {
  color: var(--text-primary);
}

.doc-tree-name {
  min-width: 0;
}

.doc-tree-caret {
  margin-left: auto;
  flex: none;
  color: var(--text-tertiary);
  transition: transform 0.2s ease, color 0.2s ease;
}

.doc-tree-group[open] > summary .doc-tree-caret {
  transform: rotate(90deg);
}

/* 展开分组下的子项：左侧一条细引导线（参考 nimbus） */
.doc-tree-group ul {
  list-style: none;
  margin: 2px 0 8px 12px;
  padding: 0 0 0 8px;
  border-left: 1px solid var(--border-color);
}

.doc-tree-link {
  font-weight: 400;
}

.doc-tree-link.is-current {
  background: rgba(15, 23, 42, 0.07);
  color: var(--text-primary);
  font-weight: 500;
}

[data-theme='dark'] .doc-tree-link.is-current {
  background: rgba(248, 250, 252, 0.08);
}

@media (hover: hover) and (pointer: fine) {
  .doc-tree-home:hover,
  .doc-tree-group summary:hover {
    background: var(--bg-secondary);
  }

  .doc-tree-link:hover {
    background: var(--bg-secondary);
    color: var(--text-primary);
  }
}

/* ============ 中间正文 ============ */
.doc-main {
  min-width: 0;
}

.doc-main-inner {
  max-width: 54rem;
  margin: 0 auto;
  padding: 24px 24px 64px;
}

.doc-breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-tertiary);
}

.doc-breadcrumb a {
  color: var(--text-tertiary);
}

.doc-breadcrumb a:hover {
  color: var(--text-primary);
}

.doc-crumb-sep {
  color: var(--text-tertiary);
  opacity: 0.5;
}

.doc-crumb-current {
  color: var(--text-secondary);
}

.doc-crumb-title {
  max-width: 22rem;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.doc-header {
  margin-top: 24px;
}

.doc-title {
  font-size: 2.25rem;
  font-weight: 600;
  line-height: 1.22;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.doc-summary {
  margin: 10px 0 0;
  font-size: 1rem;
  line-height: 1.7;
  color: var(--text-tertiary);
  text-wrap: pretty;
}

.doc-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-color);
  font-size: 0.875rem;
  color: var(--text-tertiary);
}

.doc-cat {
  padding: 2px 8px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-full);
  font-size: 0.75rem;
}

.doc-share {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: auto;
  padding: 5px 10px;
  border-radius: 6px;
  font-size: 0.8125rem;
  color: var(--text-tertiary);
  transition: background-color 0.15s ease, color 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}

@media (hover: hover) and (pointer: fine) {
  .doc-share:hover {
    background: var(--bg-secondary);
    color: var(--text-primary);
  }
}

/* 移动端目录 */
.doc-mobile-toc {
  position: sticky;
  top: 64px;
  z-index: 20;
  margin: 0 -12px;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.88);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border-color);
}

[data-theme='dark'] .doc-mobile-toc {
  background: rgba(0, 0, 0, 0.88);
}

.doc-mobile-toc-select {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-primary);
  font-family: inherit;
  font-size: 0.875rem;
  color: var(--text-primary);
  appearance: none;
}

/* 正文 */
.article-content {
  width: 100%;
  min-width: 0;
  margin-top: 24px;
  font-size: 0.9375rem;
  overflow-wrap: break-word;
}

/* 正文第一个元素不再叠加顶部外边距 */
.article-content :deep(> :first-child) {
  margin-top: 0;
}

.article-content :deep(h1),
.article-content :deep(h2),
.article-content :deep(h3),
.article-content :deep(h4) {
  margin-top: 32px;
  margin-bottom: 14px;
  scroll-margin-top: 88px;
}

.article-content :deep(h1) {
  font-size: 2rem;
}

.article-content :deep(h2) {
  font-size: 1.5rem;
}

.article-content :deep(h3) {
  font-size: 1.25rem;
}

.article-content :deep(h4) {
  font-size: 1.0625rem;
}

.article-content :deep(p) {
  margin-bottom: 14px;
  line-height: 1.8;
}

/* 代码块 */
.article-content :deep(.code-block) {
  margin: 24px 0;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: #1e1e1e;
}

.article-content :deep(.code-header) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: #2d2d2d;
  border-bottom: 1px solid #3d3d3d;
}

.article-content :deep(.code-lang) {
  font-size: 0.75rem;
  color: #888;
  text-transform: uppercase;
}

.article-content :deep(.copy-btn) {
  padding: 4px 12px;
  font-size: 0.75rem;
  color: #888;
  background: transparent;
  border: 1px solid #444;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.article-content :deep(.copy-btn:hover) {
  color: #fff;
  border-color: #666;
}

.article-content :deep(pre.hljs) {
  margin: 0;
  padding: 16px;
  background: #1e1e1e;
  overflow-x: auto;
}

.article-content :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.875rem;
  line-height: 1.6;
}

.article-content :deep(.code-line) {
  display: block;
  min-height: 1.6em;
}

.article-content :deep(.line-number) {
  display: inline-block;
  width: 40px;
  color: #555;
  text-align: right;
  padding-right: 16px;
  user-select: none;
}

.article-content :deep(.line-content) {
  color: #d4d4d4;
}

.article-content :deep(code:not(.hljs code)) {
  padding: 2px 6px;
  background: var(--bg-secondary);
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: 0.875rem;
}

.article-content :deep(pre) {
  margin: 24px 0;
  border-radius: var(--radius-lg);
  overflow-x: auto;
  max-width: 100%;
}

.article-content :deep(blockquote) {
  margin: 24px 0;
  padding: 16px 24px;
  border-left: 4px solid var(--primary-color);
  background: var(--bg-secondary);
  border-radius: 0 var(--radius-md) var(--radius-md) 0;
}

.article-content :deep(ul),
.article-content :deep(ol) {
  margin: 16px 0;
  padding-left: 24px;
}

.article-content :deep(li) {
  margin-bottom: 8px;
  line-height: 1.6;
}

.article-content :deep(a) {
  color: var(--primary-color);
  text-decoration: underline;
}

.article-content :deep(img) {
  display: block;
  max-width: 100%;
  height: auto;
  max-height: 480px;
  margin: 24px auto;
  border-radius: var(--radius-lg);
  object-fit: contain;
}

.article-content :deep(hr) {
  margin: 32px 0;
  border: none;
  border-top: 1px solid var(--border-color);
}

.article-content :deep(table) {
  width: 100%;
  margin: 20px 0;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.article-content :deep(th),
.article-content :deep(td) {
  padding: 8px 12px;
  border: 1px solid var(--border-color);
  text-align: left;
}

.article-content :deep(th) {
  background: var(--bg-secondary);
  font-weight: 600;
}

/* 上/下一篇：卡片式边框，参考 b.loadskin.com/blog */
.article-nav {
  display: grid;
  grid-template-columns: 1fr;
  align-items: stretch;
  gap: 16px;
  margin-top: 48px;
  padding-top: 32px;
  border-top: 1px solid var(--border-color);
}

@media (min-width: 640px) {
  .article-nav {
    grid-template-columns: 1fr 1fr;
  }
}

.article-nav-link {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  background: var(--bg-secondary);
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
  transition: border-color 0.2s ease;
}

.article-nav-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  color: var(--text-tertiary);
}

.article-nav-title {
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.5;
  color: var(--text-primary);
}

.article-nav-link.next {
  align-items: flex-end;
  text-align: right;
}

.article-nav-empty {
  display: none;
}

@media (min-width: 640px) {
  .article-nav-empty {
    display: block;
  }
}

@media (hover: hover) and (pointer: fine) {
  .article-nav-link:hover {
    border-color: rgba(15, 23, 42, 0.2);
  }

  [data-theme='dark'] .article-nav-link:hover {
    border-color: rgba(245, 245, 245, 0.2);
  }

  .article-nav-link:hover .article-nav-title {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
}

/* ============ 右侧目录 ============ */
.doc-toc {
  display: none;
}

.doc-toc-inner {
  padding: 24px 24px 32px 32px;
  overflow-y: auto;
  height: 100%;
  scrollbar-width: thin;
}

.doc-toc-title {
  margin: 0 0 8px;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-primary);
}

.doc-toc-nav {
  position: relative;
}

/* 当前节点指示条：SVG 路径 + dash 偏移，沿轨道（含弧线）连续滑动，参考 nimbus-docs */
.doc-toc-rail-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  color: var(--text-primary);
  pointer-events: none;
}

.doc-toc-rail-active {
  opacity: 0;
}

.doc-toc-rail-active[data-ready='true'] {
  transition: stroke-dashoffset 0.3s cubic-bezier(0.32, 0.72, 0, 1),
    stroke-dasharray 0.3s cubic-bezier(0.32, 0.72, 0, 1),
    opacity 0.2s ease;
}

.doc-toc-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.doc-toc-link {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  padding: 6px 0 6px 20px;
  border-left: 2px solid rgba(148, 163, 184, 0.7);
  font-size: 0.8125rem;
  line-height: 1.25rem;
  color: var(--text-tertiary);
  overflow-wrap: anywhere;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.doc-toc-text {
  grid-area: 1 / 1;
}

/* 用加粗副本预留宽度，避免激活时字重变化导致换行/高度跳动 */
.doc-toc-text-bold {
  visibility: hidden;
  font-weight: 500;
}

[data-theme='dark'] .doc-toc-link {
  border-left-color: rgba(148, 163, 184, 0.4);
}

.doc-toc-link.is-sub {
  margin-left: 16px;
}

/* 层级切换处的弧形轨道连接（参考 nimbus-docs） */
.doc-toc-elbow {
  display: block;
  width: 16px;
  height: 8px;
  margin-left: 1px;
  color: rgba(148, 163, 184, 0.7);
  overflow: visible;
}

[data-theme='dark'] .doc-toc-elbow {
  color: rgba(148, 163, 184, 0.4);
}

.doc-toc-link.is-active {
  color: var(--text-primary);
  font-weight: 500;
}

@media (hover: hover) and (pointer: fine) {
  .doc-toc-link:hover {
    color: var(--text-primary);
    border-left-color: rgba(15, 23, 42, 0.45);
  }

  [data-theme='dark'] .doc-toc-link:hover {
    border-left-color: rgba(245, 245, 245, 0.5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .doc-toc-rail-active[data-ready='true'] {
    transition: none;
  }
}

/* ============ 响应式 ============ */
@media (min-width: 768px) {
  .article-doc-page {
    grid-template-columns: 240px minmax(0, 1fr);
  }

  .doc-sidebar {
    display: block;
    position: sticky;
    top: 64px;
    height: calc(100vh - 64px);
    border-right: 1px solid var(--border-color);
  }
}

@media (min-width: 1024px) {
  .article-doc-page {
    grid-template-columns: 300px minmax(0, 1fr);
  }
}

@media (min-width: 1280px) {
  .article-doc-page {
    grid-template-columns: 300px minmax(0, 1fr) 288px;
  }

  .doc-toc {
    display: block;
    position: sticky;
    top: 64px;
    height: calc(100vh - 64px);
  }

  .doc-mobile-toc {
    display: none;
  }
}

@media (max-width: 767px) {
  .doc-main-inner {
    padding: 20px 20px 56px;
  }

  .doc-title {
    font-size: 1.625rem;
  }

  .doc-summary {
    font-size: 0.9375rem;
  }
}

/* ============ 加载 / 未找到 ============ */
.not-found {
  text-align: center;
  padding: 120px 20px;
  color: var(--text-tertiary);
}

.loading-spinner {
  width: 40px;
  height: 40px;
  margin: 0 auto 16px;
  border: 3px solid var(--border-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.not-found svg {
  margin-bottom: 16px;
  opacity: 0.5;
}

.not-found h2 {
  font-size: 1.5rem;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 24px;
  padding: 12px 24px;
  background: var(--primary-gradient);
  color: white;
  border-radius: var(--radius-lg);
  font-weight: 500;
}
</style>
