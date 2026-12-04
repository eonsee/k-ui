<template>
  <a-config-provider :theme="antdTheme">
    <div class="app-container" :class="{ 'dark-mode': isDark }">
      <AppHeader />
      <main
        class="main-content"
        :class="{
          'main-content--home': route.path === '/',
          'main-content--fill': route.path === '/works',
        }"
      >
        <router-view />
      </main>
      <!-- 对联 - 暂时关闭 -->
      <!-- <Couplet v-if="showCouplet" /> -->
    </div>
  </a-config-provider>
</template>

<script setup lang="ts">
import { ref, provide, computed, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { theme as antdThemeFunc } from 'ant-design-vue'
import { useBlogStore } from '@/store'
import AppHeader from '@/components/layout/AppHeader.vue'
import Couplet from '@/components/common/Couplet.vue'

const route = useRoute()
const blogStore = useBlogStore()

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem('theme')
    if (saved === 'light' || saved === 'dark') return saved === 'dark'
  } catch {
    // localStorage 不可用时回退到系统偏好
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const isDark = ref(getInitialTheme())

document.documentElement.setAttribute('data-theme', isDark.value ? 'dark' : 'light')

const showCouplet = computed(() => {
  return route.path !== '/'
})

// 主题切换：参考 chendahuang.com，用 View Transitions 从点击位置圆形扩散
const toggleTheme = (event?: MouseEvent) => {
  const next = !isDark.value

  const commit = () => {
    isDark.value = next
    document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light')
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      // 忽略隐私模式等场景下的存储异常
    }
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!event || !document.startViewTransition || reduceMotion) {
    commit()
    return
  }

  const x = event.clientX
  const y = event.clientY
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )

  document.documentElement.classList.add('theme-switching')

  const transition = document.startViewTransition(async () => {
    commit()
    await nextTick()
  })

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 500,
          easing: 'cubic-bezier(.76,.32,.29,.99)',
          pseudoElement: '::view-transition-new(root)',
        }
      )
    })
    .catch(() => {})

  transition.finished
    .catch(() => {})
    .finally(() => {
      document.documentElement.classList.remove('theme-switching')
    })
}

// 季节对应的 Ant Design 主色
const seasonColors: Record<string, string> = {
  spring: '#22c55e',
  summer: '#06b6d4',
  autumn: '#f97316',
  winter: '#6366f1',
}

// 固定使用夏季配色，关闭随四季变化
const FIXED_SEASON = 'summer'
document.documentElement.setAttribute('data-season', FIXED_SEASON)

// Ant Design 动态主题
const antdTheme = computed(() => ({
  algorithm: isDark.value ? antdThemeFunc.darkAlgorithm : antdThemeFunc.defaultAlgorithm,
  token: {
    colorPrimary: seasonColors[FIXED_SEASON] || '#06b6d4',
    ...(isDark.value
      ? {
          colorBgBase: '#000000',
          colorBgContainer: '#0d0d0d',
          colorBgElevated: '#141414',
        }
      : {}),
  },
}))

provide('theme', { isDark, toggleTheme })
</script>

<style>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
  transition: background-color 0.3s ease;
}

.main-content {
  flex: 1;
  padding-top: 64px;
  view-transition-name: page-content;
}

/* 主题切换走根节点的圆形扩散，主内容不参与独立快照 */
html.theme-switching .main-content {
  view-transition-name: none;
}

/* 首页 Hero 延伸到导航栏下方，让透明导航浮在内容之上 */
.main-content--home {
  padding-top: 0;
}

/* 作品页内容较少：让页面填满主区域，使卡片与底部栏间距均衡 */
.main-content--fill {
  display: flex;
  flex-direction: column;
}

.main-content--fill > .works-page {
  flex: 1 0 auto;
}

/* 文章页左侧目录树和右侧 TOC 不参与页面过渡：参考 nimbus，切换文章时侧栏保持静止，只有正文淡入淡出 */
html.route-transition .doc-sidebar {
  view-transition-name: doc-sidebar;
}

html.route-transition .doc-toc {
  view-transition-name: doc-toc;
}

html.route-transition::view-transition-group(doc-sidebar),
html.route-transition::view-transition-group(doc-toc) {
  animation: none;
}

html.route-transition::view-transition-old(doc-sidebar),
html.route-transition::view-transition-new(doc-sidebar),
html.route-transition::view-transition-old(doc-toc),
html.route-transition::view-transition-new(doc-toc) {
  animation: none;
}

/* 路由切换：参考 docs.fios.top，内容轻微缩放归位 + 4px 上移淡入 */
html.route-transition {
  /* 切换文章时路由会复位滚动，这里不要平滑滚动，避免过渡时整页滚动造成晃动 */
  scroll-behavior: auto;
}

html.route-transition::view-transition-group(page-content) {
  /* 关闭浏览器默认 morph：滚动较深时它会带动整页快照滑动，看起来像屏幕晃动 */
  animation: none;
}

html.route-transition::view-transition-old(page-content) {
  /* 以当前可视区域中心为缩放原点，避免滚动较深时快照缩放带动画面位移 */
  transform-origin: 50% var(--vt-old-origin-y, 50%);
  animation: page-fade-out 0.2s cubic-bezier(0.32, 0.72, 0, 1) both;
}

html.route-transition::view-transition-new(page-content) {
  transform-origin: 50% var(--vt-new-origin-y, 50%);
  animation: page-fade-in 0.2s cubic-bezier(0.32, 0.72, 0, 1) both;
}

@keyframes page-fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

@keyframes page-fade-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 首页 ↔ 文章：保留 fios 那种轻微缩放归位的效果；文章之间切换保持纯淡入淡出 */
html.route-transition.route-scale::view-transition-old(page-content) {
  animation-name: page-zoom-out;
}

html.route-transition.route-scale::view-transition-new(page-content) {
  animation-name: page-zoom-in;
}

@keyframes page-zoom-out {
  from {
    opacity: 1;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(1.025);
  }
}

@keyframes page-zoom-in {
  from {
    opacity: 0;
    transform: translateY(4px) scale(0.975);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
