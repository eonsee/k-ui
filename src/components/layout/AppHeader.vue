<template>
  <header
    class="app-header"
    :class="{ 'header-scrolled': isScrolled, 'header-menu-open': isMobileMenuOpen }"
  >
    <div class="container header-container">
      <router-link to="/" class="logo" aria-label="oaken — 首页">
        <span class="logo-word">oaken</span>
      </router-link>

      <nav class="nav-menu" aria-label="主导航">
        <router-link
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="nav-link"
        >
          <span class="nav-link-bubble" aria-hidden="true"></span>
          <span class="nav-link-text">{{ item.name }}</span>
        </router-link>
      </nav>

      <div class="header-actions">
        <button
          class="theme-toggle"
          @click="toggleTheme($event)"
          :title="isDark ? '切换到亮色模式' : '切换到暗色模式'"
        >
          <Moon v-if="isDark" :size="20" :stroke-width="1.6" />
          <Sun v-else :size="20" :stroke-width="1.6" />
        </button>

        <button
          class="mobile-menu-btn"
          @click="toggleMobileMenu"
          :aria-label="isMobileMenuOpen ? '关闭菜单' : '打开菜单'"
          :aria-expanded="isMobileMenuOpen"
          aria-controls="mobile-menu"
        >
          <X v-if="isMobileMenuOpen" :size="20" :stroke-width="1.6" />
          <Menu v-else :size="20" :stroke-width="1.6" />
        </button>
      </div>
    </div>
  </header>

  <!-- 移动端全屏菜单：从 header 下方滑下 -->
  <div
    id="mobile-menu"
    class="mobile-menu"
    :class="{ 'is-open': isMobileMenuOpen }"
    :aria-hidden="!isMobileMenuOpen"
    :inert="!isMobileMenuOpen"
  >
    <nav class="mobile-nav" aria-label="移动端导航">
      <router-link
        v-for="(item, index) in menuItems"
        :key="item.path"
        :to="item.path"
        class="mobile-nav-link"
        @click="closeMobileMenu"
      >
        <span class="mobile-nav-index">{{ String(index + 1).padStart(2, '0') }}</span>
        <span class="mobile-nav-label">{{ item.name }}</span>
      </router-link>
    </nav>

    <div class="mobile-menu-footer">
      <a :href="`mailto:${contactEmail}`" class="mobile-menu-email">{{ contactEmail }}</a>
      <span class="mobile-menu-tagline">每一步，都算数</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, inject, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Sun, Moon, Menu, X } from 'lucide-vue-next'
import { useBlogStore } from '@/store'

const blogStore = useBlogStore()
const contactEmail = computed(() => blogStore.profileData.email || 'info@mayekun.com')

const { isDark, toggleTheme } = inject('theme') as {
  isDark: { value: boolean }
  toggleTheme: (event?: MouseEvent) => void
}

const route = useRoute()

const isScrolled = ref(false)
const isMobileMenuOpen = ref(false)

const menuItems = [
  { name: '首页', path: '/' },
  { name: '文章', path: '/articles' },
  { name: '作品', path: '/works' },
  { name: '关于', path: '/about' },
]

const handleScroll = () => {
  isScrolled.value = window.scrollY > 40
}

const toggleMobileMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value
}

const closeMobileMenu = () => {
  isMobileMenuOpen.value = false
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') closeMobileMenu()
}

const handleResize = () => {
  if (window.innerWidth > 768) closeMobileMenu()
}

// 菜单打开时锁定页面滚动
watch(isMobileMenuOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

// 路由变化时关闭菜单
watch(() => route.path, closeMobileMenu)

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('resize', handleResize)
  document.body.style.overflow = ''
})
</script>

<style scoped>
.app-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  height: 64px;
  background: transparent;
  border-bottom: 1px solid transparent;
  transition: background-color 0.3s ease, border-color 0.3s ease, backdrop-filter 0.3s ease;
}

/* 滚动后或菜单展开时：半透明背景 + 毛玻璃 + 底边框 */
.header-scrolled,
.header-menu-open {
  background: rgba(255, 255, 255, 0.88);
  -webkit-backdrop-filter: blur(20px);
  backdrop-filter: blur(20px);
  border-bottom-color: var(--border-color);
}

[data-theme='dark'] .app-header.header-scrolled,
[data-theme='dark'] .app-header.header-menu-open {
  background: rgba(0, 0, 0, 0.88);
}

.header-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
}

.logo {
  display: flex;
  align-items: center;
}

.logo-word {
  font-family: var(--font-serif);
  font-size: 1.125rem;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
  letter-spacing: -0.01em;
  color: var(--text-primary);
}

.nav-menu {
  display: flex;
  align-items: center;
  gap: 4px;
}

.nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: var(--radius-full);
  padding: 6px 14px;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 500;
  color: var(--text-secondary);
  transition: color 0.3s ease;
}

.nav-link.router-link-active {
  color: var(--text-primary);
}

/* 悬停时从中心放大的圆形色块 */
.nav-link-bubble {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 180%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.06);
  transform: translate(-50%, -50%) scale(0);
  transition: transform 0.3s ease-out;
  pointer-events: none;
}

[data-theme='dark'] .nav-link-bubble {
  background: rgba(248, 250, 252, 0.08);
}

/* 仅在支持悬停的精确指针设备上响应 hover，避免移动端点击后样式残留 */
@media (hover: hover) and (pointer: fine) {
  .nav-link:hover {
    color: var(--text-primary);
  }

  .nav-link:hover .nav-link-bubble {
    transform: translate(-50%, -50%) scale(1);
  }
}

.nav-link-text {
  position: relative;
  z-index: 1;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 图标按钮悬停：与导航菜单项一致的圆形气泡 */
.theme-toggle,
.mobile-menu-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid transparent;
  color: var(--text-secondary);
  -webkit-tap-highlight-color: transparent;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}

@media (hover: hover) and (pointer: fine) {
  .theme-toggle:hover,
  .mobile-menu-btn:hover {
    background: rgba(15, 23, 42, 0.06);
    color: var(--text-primary);
    border-color: transparent;
  }
}

[data-theme='dark'] .theme-toggle:hover,
[data-theme='dark'] .mobile-menu-btn:hover {
  background: rgba(248, 250, 252, 0.08);
}

/* 触摸设备：按下时给即时反馈，松手即恢复，不做残留 */
@media (hover: none) {
  .theme-toggle:active,
  .mobile-menu-btn:active {
    background: rgba(15, 23, 42, 0.06);
    color: var(--text-primary);
    border-color: transparent;
  }

  [data-theme='dark'] .theme-toggle:active,
  [data-theme='dark'] .mobile-menu-btn:active {
    background: rgba(248, 250, 252, 0.08);
  }
}

.mobile-menu-btn {
  display: none;
}

/* 移动端全屏菜单 */
.mobile-menu {
  position: fixed;
  top: 64px;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
  display: none;
  flex-direction: column;
  padding: 8px 24px 32px;
  background: var(--bg-primary);
  overflow-y: auto;
  visibility: hidden;
  transform: translateY(-101%);
  transition: transform 0.5s cubic-bezier(0.76, 0.32, 0.29, 0.99), visibility 0.5s;
}

.mobile-menu.is-open {
  transform: translateY(0);
  visibility: visible;
}

.mobile-nav {
  display: flex;
  flex-direction: column;
}

.mobile-nav-link {
  display: flex;
  align-items: baseline;
  gap: 16px;
  padding: 20px 0;
  border-bottom: 1px solid var(--border-color);
  font-size: clamp(1.9rem, 8vw, 2.8rem);
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  -webkit-tap-highlight-color: transparent;
  transition: color 0.2s ease;
}

.mobile-nav-link.router-link-active {
  color: var(--primary-color);
}

@media (hover: hover) and (pointer: fine) {
  .mobile-nav-link:hover {
    color: var(--primary-color);
  }
}

.mobile-nav-index {
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  font-weight: 400;
  letter-spacing: 0.1em;
  color: var(--primary-color);
}

.mobile-menu-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-top: auto;
  padding-top: 32px;
}

.mobile-menu-email {
  padding-bottom: 4px;
  border-bottom: 1px solid var(--border-color);
  font-size: 0.875rem;
  color: var(--text-secondary);
  transition: color 0.2s ease, border-color 0.2s ease;
}

@media (hover: hover) and (pointer: fine) {
  .mobile-menu-email:hover {
    color: var(--primary-color);
    border-color: var(--primary-color);
  }
}

.mobile-menu-tagline {
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  color: var(--text-tertiary);
}

@media (max-width: 768px) {
  .nav-menu {
    display: none;
  }

  .mobile-menu-btn {
    display: flex;
  }

  .mobile-menu {
    display: flex;
  }
}
</style>
