<!--
  顶部标题栏组件
  - 左侧：Agent 头像 + 名称 + 状态
  - 右侧：设置按钮
-->
<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';

defineProps<{
  title?: string
  showNewChat?: boolean
}>()

const emit = defineEmits<{
  toggleSettings: []
  newChat: []
}>()

const router = useRouter()
const route = useRoute()
</script>

<template>
  <header
    class="h-16 bg-white border-b border-border-light flex items-center justify-between px-6 select-none"
  >
    <!-- 左侧：Agent 信息 + 导航 -->
    <div class="flex items-center gap-6">
      <!-- Agent 头像 + 名称 -->
      <div class="flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center text-white text-lg font-bold shadow-sm"
        >
          <i class="fa-solid fa-robot text-lg"></i>
        </div>
        <div>
          <h1 class="text-base font-semibold text-text-primary leading-tight">
            {{ title || 'AI 智能助手' }}
          </h1>
          <div class="flex items-center gap-1.5 mt-0.5">
            <span class="w-1.5 h-1.5 rounded-full bg-green-500"></span>
            <span class="text-xs text-text-tertiary">在线 · 随时为你服务</span>
          </div>
        </div>
      </div>
      <!-- 导航链接 -->
      <nav class="flex items-center gap-1">
        <button
          class="px-3 h-8 rounded-lg text-sm transition-colors duration-200"
          :class="route.path === '/' ? 'bg-primary-lighter text-primary font-medium' : 'text-text-tertiary hover:text-text-secondary hover:bg-gray-100'"
          @click="router.push('/')"
        >
          <i class="fa-regular fa-comment-dots mr-1.5"></i>对话
        </button>
        <button
          class="px-3 h-8 rounded-lg text-sm transition-colors duration-200"
          :class="route.path === '/knowledge' ? 'bg-primary-lighter text-primary font-medium' : 'text-text-tertiary hover:text-text-secondary hover:bg-gray-100'"
          @click="router.push('/knowledge')"
        >
          <i class="fa-regular fa-folder-open mr-1.5"></i>知识库
        </button>
      </nav>
    </div>

    <!-- 右侧：操作按钮 -->
    <div class="flex items-center gap-2">
      <!-- 新对话按钮 -->
      <button
        v-if="showNewChat"
        class="px-3 h-9 rounded-lg text-sm text-text-secondary hover:bg-gray-100 flex items-center gap-1.5 transition-colors duration-200"
        title="新对话"
        @click="emit('newChat')"
      >
        <i class="fa-regular fa-pen-to-square"></i>
        新对话
      </button>
      <!-- 设置按钮 -->
      <button
        class="w-9 h-9 rounded-lg hover:bg-gray-100 flex items-center justify-center text-text-tertiary hover:text-text-secondary transition-colors duration-200"
        title="设置"
        @click="emit('toggleSettings')"
      >
        <i class="fa-solid fa-gear text-lg"></i>
      </button>
    </div>
  </header>
</template>
