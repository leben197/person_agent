<!--
  消息气泡组件
  - 用户消息：右对齐，蓝色气泡
  - AI 消息：左对齐，白色气泡 + 头像
  - 支持打字加载动效
-->
<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  isStreaming?: boolean
}

const props = defineProps<{
  message: Message
}>()

const displayContent = ref('')
const showCursor = ref(true)

// 打字机效果：当 AI 流式输出时逐字显示
watch(
  () => props.message.content,
  (val) => {
    if (props.message.isStreaming) {
      displayContent.value = val
    } else {
      displayContent.value = val
    }
  },
  { immediate: true }
)

// 闪烁光标
onMounted(() => {
  if (props.message.isStreaming) {
    setInterval(() => {
      showCursor.value = !showCursor.value
    }, 530)
  }
})
</script>

<template>
  <div
    class="flex w-full mb-5 animate-fade-in"
    :class="message.role === 'user' ? 'justify-end' : 'justify-start'"
  >
    <!-- AI 消息：左侧头像 -->
    <div
      v-if="message.role === 'assistant'"
      class="flex items-start gap-3 max-w-[80%]"
    >
      <!-- AI 头像 -->
      <div
        class="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary-light
               flex items-center justify-center text-white text-sm shrink-0 mt-1 shadow-sm"
      >
        <i class="fa-solid fa-robot"></i>
      </div>

      <!-- AI 气泡 -->
      <div>
        <div
          class="bubble-ai text-sm leading-relaxed whitespace-pre-wrap break-words"
        >
          {{ displayContent }}
          <!-- 打字光标 -->
          <span
            v-if="message.isStreaming"
            class="inline-block w-[2px] h-4 bg-primary ml-0.5 align-text-bottom"
            :class="{ 'opacity-0': !showCursor }"
          ></span>
        </div>
        <!-- 打字加载动效：三跳点 -->
        <div v-if="message.isStreaming && !displayContent" class="flex gap-1 mt-2 ml-1">
          <span
            v-for="i in 3"
            :key="i"
            class="w-2 h-2 rounded-full bg-gray-400 animate-typing-dot"
            :style="{ animationDelay: `${(i - 1) * 0.2}s` }"
          ></span>
        </div>
        <!-- 时间戳 -->
        <p class="text-xs text-text-disabled mt-1 ml-1">
          {{ message.timestamp.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }}
        </p>
      </div>
    </div>

    <!-- 用户消息：右侧气泡 -->
    <div
      v-if="message.role === 'user'"
      class="flex items-start gap-3 max-w-[80%] flex-row-reverse"
    >
      <!-- 用户头像 -->
      <div
        class="w-9 h-9 rounded-xl bg-gray-200 flex items-center justify-center text-gray-600 text-sm shrink-0 mt-1"
      >
        <i class="fa-solid fa-user"></i>
      </div>

      <!-- 用户气泡 -->
      <div>
        <div
          class="bubble-user text-sm leading-relaxed whitespace-pre-wrap break-words"
        >
          {{ displayContent }}
        </div>
        <p class="text-xs text-text-disabled mt-1 text-right mr-1">
          {{ message.timestamp.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }}
        </p>
      </div>
    </div>
  </div>
</template>
