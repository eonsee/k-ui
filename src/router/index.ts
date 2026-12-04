import { createRouter, createWebHistory } from 'vue-router'
import { nextTick } from 'vue'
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

// 路由切换：把导航提交放进 View Transition 的更新回调里，等新页面渲染完成再拍快照，
// 否则快照可能拍到尚未挂载的路由视图，过渡会退化成瞬时切换
type ViewTransitionHandle = { finished: Promise<void> }
const beginViewTransition = (callback: () => void | Promise<void>) => {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void | Promise<void>) => ViewTransitionHandle
  }
  return doc.startViewTransition!(callback)
}

let routeTransitioning = false

router.beforeEach((to, from, next) => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (
    typeof (document as unknown as { startViewTransition?: unknown }).startViewTransition !== 'function' ||
    routeTransitioning ||
    reduceMotion ||
    from.matched.length === 0 ||
    to.path === from.path
  ) {
    next()
    return
  }

  routeTransitioning = true
  const root = document.documentElement
  root.classList.add('route-transition')
  // 首页进出且未滚动时保留浏览器的 group morph（对标 docs.fios.top）；
  // 滚动较深时快照会随文档位移，关闭 morph 只做淡入淡出
  if (window.scrollY === 0 && (from.path === '/' || to.path === '/')) {
    root.classList.add('route-morph')
  }

  let advanced = false
  const advance = () => {
    if (advanced) return
    advanced = true
    next()
  }
  const cleanup = () => {
    root.classList.remove('route-transition', 'route-morph')
    routeTransitioning = false
  }

  // 回调没能及时执行时兜底，避免导航卡住
  const timer = window.setTimeout(() => {
    advance()
    cleanup()
  }, 800)

  try {
    const transition = beginViewTransition(async () => {
      advance()
      // 等本次导航确认（含异步路由组件加载）并完成 Vue 渲染后再拍新快照；
      // 过渡更新阶段渲染暂停，rAF 不触发，所以用 afterEach + nextTick
      await new Promise<void>((resolve) => {
        const stop = router.afterEach((done) => {
          if (done.fullPath !== to.fullPath) return
          stop()
          nextTick(() => resolve())
        })
        window.setTimeout(() => {
          stop()
          resolve()
        }, 500)
      })
    })
    transition.finished
      .catch(() => {})
      .finally(() => {
        window.clearTimeout(timer)
        cleanup()
      })
  } catch {
    window.clearTimeout(timer)
    advance()
    cleanup()
  }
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
