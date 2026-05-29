<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useConversationsStore } from '../stores/conversations'

const conversations = useConversationsStore()
const router = useRouter()
const route = useRoute()
const editingId = ref<string | null>(null)
const editTitle = ref('')
const searchQuery = ref('')

const filteredList = computed(() => {
  if (!searchQuery.value) return conversations.list
  const q = searchQuery.value.toLowerCase()
  return conversations.list.filter((c) => c.title.toLowerCase().includes(q))
})

function startEdit(id: string, title: string) {
  editingId.value = id
  editTitle.value = title
}

function confirmEdit() {
  if (editingId.value && editTitle.value.trim()) {
    conversations.renameConversation(editingId.value, editTitle.value.trim())
  }
  editingId.value = null
}

function newConversation() {
  conversations.createConversation()
}

function formatDate(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  if (isToday) return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
}
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-header">
      <h2 class="logo" @click="router.push('/')">
        <span class="logo-icon">🧠</span>
        Person Agent
      </h2>
    </div>

    <div class="sidebar-actions">
      <button class="new-chat-btn" @click="newConversation">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
        新的对话
      </button>
    </div>

    <div class="search-box">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.5"/>
        <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
      <input
        v-model="searchQuery"
        type="text"
        placeholder="搜索对话..."
        class="search-input"
      />
    </div>

    <nav class="conversation-list">
      <div
        v-for="conv in filteredList"
        :key="conv.id"
        class="conversation-item"
        :class="{ active: conv.id === conversations.activeId }"
        @click="conversations.setActive(conv.id)"
      >
        <template v-if="editingId === conv.id">
          <input
            v-model="editTitle"
            class="edit-input"
            @keyup.enter="confirmEdit"
            @keyup.escape="editingId = null"
            @blur="confirmEdit"
            @click.stop
            autofocus
          />
        </template>
        <template v-else>
          <div class="conv-title">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M2 3h12v10H2z" stroke="currentColor" stroke-width="1.5" fill="none"/>
              <path d="M5 7h6M5 9.5h4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
            </svg>
            <span class="conv-title-text">{{ conv.title }}</span>
          </div>
          <div class="conv-meta">
            <span class="conv-date">{{ formatDate(conv.createdAt) }}</span>
            <div class="conv-actions">
              <button class="icon-btn" @click.stop="startEdit(conv.id, conv.title)" title="重命名">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                  <path d="M11.5 1.5l3 3L5 14H2v-3l9.5-9.5z" stroke="currentColor" stroke-width="1.5"/>
                </svg>
              </button>
              <button class="icon-btn danger" @click.stop="conversations.deleteConversation(conv.id)" title="删除">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                  <path d="M2 4h12M5 4V2.5A1.5 1.5 0 016.5 1h3A1.5 1.5 0 0111 2.5V4M13 6v7.5A1.5 1.5 0 0111.5 15h-7A1.5 1.5 0 013 13.5V6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
              </button>
            </div>
          </div>
        </template>
      </div>

      <div v-if="filteredList.length === 0" class="empty-hint">
        <p>{{ searchQuery ? '没有匹配的对话' : '暂无对话，开始新的对话吧' }}</p>
      </div>
    </nav>

    <div class="sidebar-footer">
      <button class="nav-btn" :class="{ active: route.path === '/settings' }" @click="router.push('/settings')">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="2.5" stroke="currentColor" stroke-width="1.5"/>
          <path d="M8 1v2M8 13v2M1 8h2M13 8h2M2.5 2.5l1.5 1.5M12 12l1.5 1.5M2.5 13.5l1.5-1.5M12 4l1.5-1.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        Agent 配置
      </button>
      <button class="nav-btn" :class="{ active: route.path === '/knowledge' }" @click="router.push('/knowledge')">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M2 3h5l2 2h5v8H2V3z" stroke="currentColor" stroke-width="1.5" fill="none"/>
        </svg>
        知识库
      </button>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 280px;
  min-width: 280px;
  height: 100vh;
  background: #f8f9fa;
  border-right: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar-header {
  padding: 16px 16px 0;
}

.logo {
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #1a1a1a;
  user-select: none;
}

.logo-icon {
  font-size: 20px;
}

.sidebar-actions {
  padding: 12px 16px;
}

.new-chat-btn {
  width: 100%;
  padding: 10px 16px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  color: #333;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.15s;
}

.new-chat-btn:hover {
  background: #f0f0f0;
  border-color: #d1d5db;
}

.search-box {
  padding: 0 16px 8px;
  position: relative;
  display: flex;
  align-items: center;
}

.search-box svg {
  position: absolute;
  left: 24px;
  color: #999;
}

.search-input {
  width: 100%;
  padding: 8px 12px 8px 32px;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 12px;
  background: #eef0f2;
  color: #333;
  outline: none;
  transition: all 0.15s;
}

.search-input:focus {
  background: #fff;
  border-color: #2563eb;
}

.conversation-list {
  flex: 1;
  overflow-y: auto;
  padding: 0 8px;
}

.conversation-item {
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  margin-bottom: 2px;
  transition: background 0.1s;
}

.conversation-item:hover {
  background: #eef0f2;
}

.conversation-item.active {
  background: #e0e7ff;
}

.conv-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  color: #1a1a1a;
}

.conv-title-text {
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.conv-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-left: 22px;
}

.conv-date {
  font-size: 11px;
  color: #999;
}

.conv-actions {
  display: none;
  gap: 2px;
}

.conversation-item:hover .conv-actions {
  display: flex;
}

.icon-btn {
  background: none;
  border: none;
  padding: 4px;
  cursor: pointer;
  color: #999;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover {
  color: #2563eb;
  background: #dbeafe;
}

.icon-btn.danger:hover {
  color: #ef4444;
  background: #fee2e2;
}

.edit-input {
  width: 100%;
  padding: 4px 8px;
  border: 1px solid #2563eb;
  border-radius: 4px;
  font-size: 13px;
  outline: none;
}

.empty-hint {
  padding: 32px 16px;
  text-align: center;
  color: #999;
  font-size: 13px;
}

.sidebar-footer {
  padding: 12px 8px;
  border-top: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-btn {
  padding: 8px 12px;
  background: none;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  color: #555;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.1s;
}

.nav-btn:hover {
  background: #eef0f2;
  color: #333;
}

.nav-btn.active {
  background: #e0e7ff;
  color: #2563eb;
}
</style>
