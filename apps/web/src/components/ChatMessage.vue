<script setup lang="ts">
import hljs from 'highlight.js';
import { marked } from 'marked';
import { computed } from 'vue';
import type { Message } from '../types';

const props = defineProps<{
  message: Message
}>()

// 配置 marked 使用 highlight.js
marked.setOptions({
  // @ts-expect-error marked types
  highlight(code: string, lang: string) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(code, { language: lang }).value
      } catch { /* fallthrough */ }
    }
    return hljs.highlightAuto(code).value
  },
  breaks: true,
  gfm: true,
})

const renderedContent = computed(() => {
  try {
    return marked(props.message.content || '')
  } catch {
    return props.message.content
  }
})

const isUser = computed(() => props.message.role === 'user')
const isAssistant = computed(() => props.message.role === 'assistant')
const isStreaming = computed(() => props.message.status === 'streaming')
const isError = computed(() => props.message.status === 'error')

function copyCode(code: string) {
  navigator.clipboard.writeText(code)
}
</script>

<template>
  <div
    class="message"
    :class="{
      'message-user': isUser,
      'message-assistant': isAssistant,
      'message-streaming': isStreaming,
      'message-error': isError,
    }"
  >
    <div class="message-avatar">
      <span v-if="isUser">👤</span>
      <span v-else>🤖</span>
    </div>

    <div class="message-body">
      <div class="message-role">
        {{ isUser ? '你' : 'Agent' }}
        <span v-if="isStreaming" class="streaming-badge">思考中...</span>
        <span v-if="isError" class="error-badge">出错了</span>
      </div>

      <div class="message-content" v-if="isUser">{{ message.content }}</div>

      <div class="message-content markdown-body" v-else v-html="renderedContent"></div>

      <div v-if="isStreaming && !message.content" class="typing-indicator">
        <span class="dot"></span>
        <span class="dot"></span>
        <span class="dot"></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.message {
  display: flex;
  gap: 12px;
  padding: 16px 24px;
  max-width: 860px;
  margin: 0 auto;
  width: 100%;
}

.message-user {
  flex-direction: row-reverse;
}

.message-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.message-user .message-avatar {
  background: #dbeafe;
}

.message-assistant .message-avatar {
  background: #f0f0f0;
}

.message-body {
  flex: 1;
  min-width: 0;
}

.message-user .message-body {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.message-role {
  font-size: 12px;
  font-weight: 600;
  color: #666;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.streaming-badge {
  font-size: 11px;
  color: #2563eb;
  background: #dbeafe;
  padding: 1px 8px;
  border-radius: 10px;
  font-weight: 400;
  animation: pulse 1.5s ease-in-out infinite;
}

.error-badge {
  font-size: 11px;
  color: #ef4444;
  background: #fee2e2;
  padding: 1px 8px;
  border-radius: 10px;
  font-weight: 400;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.message-content {
  font-size: 14px;
  line-height: 1.7;
  color: #1a1a1a;
  white-space: pre-wrap;
  word-break: break-word;
}

.message-user .message-content {
  background: #2563eb;
  color: #fff;
  padding: 8px 14px;
  border-radius: 16px 16px 4px 16px;
  max-width: 70%;
}

.message-assistant .message-content {
  width: 100%;
}

.message-error .message-content {
  color: #ef4444;
}

/* Markdown 样式覆盖 */
.markdown-body :deep(p) {
  margin-bottom: 8px;
}

.markdown-body :deep(p:last-child) {
  margin-bottom: 0;
}

.markdown-body :deep(pre) {
  background: #1e1e2e;
  color: #cdd6f4;
  padding: 16px;
  border-radius: 8px;
  overflow-x: auto;
  margin: 8px 0;
  font-size: 13px;
  line-height: 1.5;
  position: relative;
}

.markdown-body :deep(code) {
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  font-size: 13px;
}

.markdown-body :deep(p code) {
  background: #f0f0f0;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 13px;
  color: #e74c3c;
}

.markdown-body :deep(pre code) {
  background: none;
  padding: 0;
  color: inherit;
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  padding-left: 20px;
  margin: 8px 0;
}

.markdown-body :deep(li) {
  margin-bottom: 4px;
}

.markdown-body :deep(blockquote) {
  border-left: 3px solid #2563eb;
  padding-left: 12px;
  color: #666;
  margin: 8px 0;
}

.markdown-body :deep(h1),
.markdown-body :deep(h2),
.markdown-body :deep(h3),
.markdown-body :deep(h4) {
  margin: 16px 0 8px;
  font-weight: 600;
}

.markdown-body :deep(h1) { font-size: 18px; }
.markdown-body :deep(h2) { font-size: 16px; }
.markdown-body :deep(h3) { font-size: 15px; }

.markdown-body :deep(table) {
  border-collapse: collapse;
  width: 100%;
  margin: 8px 0;
  font-size: 13px;
}

.markdown-body :deep(th),
.markdown-body :deep(td) {
  border: 1px solid #e5e7eb;
  padding: 6px 12px;
  text-align: left;
}

.markdown-body :deep(th) {
  background: #f8f9fa;
  font-weight: 600;
}

.markdown-body :deep(a) {
  color: #2563eb;
  text-decoration: none;
}

.markdown-body :deep(a:hover) {
  text-decoration: underline;
}

.markdown-body :deep(hr) {
  border: none;
  border-top: 1px solid #e5e7eb;
  margin: 16px 0;
}

.typing-indicator {
  display: flex;
  gap: 4px;
  padding: 8px 0;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #999;
  animation: bounce 1.4s ease-in-out infinite;
}

.dot:nth-child(2) { animation-delay: 0.2s; }
.dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes bounce {
  0%, 60%, 100% { transform: translateY(0); }
  30% { transform: translateY(-4px); }
}
</style>
