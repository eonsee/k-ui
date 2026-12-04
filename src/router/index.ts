import { createRouter, createWebHistory } from 'vue-router'
import { trackPageview } from '@/lib/analytics'

// 定义路由配置
const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/Home.vue'),
    meta: { title: '马业坤' }
  },
  {
    path: '/articles',
    name: 'articles',
    component: () => import('@/views/Articles.vue'),
    meta: { title: '马业坤-文章' }
  },
  {
    path: '/article/:id',
    name: 'article-detail',
    component: () => import('@/views/ArticleDetail.vue'),
    meta: { title: '马业坤-文章详情' }
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('@/views/About.vue'),
    meta: { title: '马业坤-关于' }
  },
  {
    path: '/works',
    name: 'works',
    component: () => import('@/views/Works.vue'),
    meta: { title: '马业坤-作品' }
  },
]

// 创建路由实例
const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

// 路由守卫 - 设置页面标题
router.beforeEach((to, from, next) => {
  document.title = (to.meta.title as string) || '马业坤'
  next()
})

// 路由切换：采用与 nimbus 相同的 View Transitions（180ms 交叉淡化，仅主内容区）
type ViewTransitionHandle = { finished: Promise<void> }
const beginViewTransition = (callback: () => void | Promise<void>) => {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void | Promise<void>) => ViewTransitionHandle
  }
  return doc.startViewTransition!(callback)
}

let routeTransitioning = false

router.beforeEach(async (to, from) => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (
    typeof (document as unknown as { startViewTransition?: unknown }).startViewTransition !== 'function' ||
    routeTransitioning ||
    reduceMotion ||
    from.matched.length === 0 ||
    to.path === from.path
  ) {
    return true
  }

  routeTransitioning = true
  const root = document.documentElement
  root.classList.add('route-transition')
  // 首页 ↔ 文章使用带缩放的过渡，文章之间只淡入淡出（对标 nimbus）
  const useScale = from.path === '/' || to.path === '/'
  if (useScale) root.classList.add('route-scale')
  // 缩放原点是快照内的像素坐标：旧页面以当前可视中心为准，新页面复位到顶部
  root.style.setProperty('--vt-old-origin-y', `${window.scrollY + window.innerHeight / 2}px`)
  root.style.setProperty('--vt-new-origin-y', `${window.innerHeight / 2}px`)

  const cleanup = () => {
    root.classList.remove('route-transition', 'route-scale')
    root.style.removeProperty('--vt-old-origin-y')
    root.style.removeProperty('--vt-new-origin-y')
    routeTransitioning = false
  }

  await new Promise<void>((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      resolve()
    }
    // 后台标签页里渲染机会可能被推迟，超时则放弃过渡，避免卡住导航
    const timer = window.setTimeout(() => {
      cleanup()
      finish()
    }, 800)

    try {
      const transition = beginViewTransition(() => {
        finish()
      })
      transition.finished
        .catch(() => {})
        .finally(() => {
          window.clearTimeout(timer)
          cleanup()
        })
    } catch {
      window.clearTimeout(timer)
      cleanup()
      finish()
    }
  })

  return true
})

// 路由切换上报 PV（首次进入由 hm.js 自动统计，避免重复上报）
let isFirstNavigation = true
router.afterEach((to) => {
  if (isFirstNavigation) {
    isFirstNavigation = false
    return
  }
  trackPageview(to.fullPath)
})

export default router
