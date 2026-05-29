import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Conversation, Message } from '../types'

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

export const useConversationsStore = defineStore('conversations', () => {
  const list = ref<Conversation[]>([])
  const activeId = ref<string | null>(null)

  const activeConversation = computed(() =>
    list.value.find((c) => c.id === activeId.value) ?? null
  )

  const activeMessages = computed(() =>
    activeConversation.value?.messages ?? []
  )

  function createConversation(title?: string): Conversation {
    const conv: Conversation = {
      id: generateId(),
      title: title || '新的对话',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
      model: 'gpt-4o',
      systemPrompt: '',
    }
    list.value.unshift(conv)
    activeId.value = conv.id
    saveToLocal()
    return conv
  }

  function deleteConversation(id: string) {
    const idx = list.value.findIndex((c) => c.id === id)
    if (idx === -1) return
    list.value.splice(idx, 1)
    if (activeId.value === id) {
      activeId.value = list.value[0]?.id ?? null
    }
    saveToLocal()
  }

  function renameConversation(id: string, title: string) {
    const conv = list.value.find((c) => c.id === id)
    if (!conv) return
    conv.title = title
    conv.updatedAt = new Date().toISOString()
    saveToLocal()
  }

  function setActive(id: string) {
    activeId.value = id
  }

  function addMessage(convId: string, message: Message) {
    const conv = list.value.find((c) => c.id === convId)
    if (!conv) return
    conv.messages.push(message)
    conv.updatedAt = new Date().toISOString()
    // 自动根据第一条用户消息生成标题
    if (conv.messages.length === 1 && message.role === 'user') {
      conv.title = message.content.slice(0, 30) + (message.content.length > 30 ? '...' : '')
    }
    saveToLocal()
  }

  function updateMessage(convId: string, msgId: string, partial: Partial<Message>) {
    const conv = list.value.find((c) => c.id === convId)
    if (!conv) return
    const msg = conv.messages.find((m) => m.id === msgId)
    if (!msg) return
    Object.assign(msg, partial)
    saveToLocal()
  }

  /** 流式追加最后一条消息的内容 */
  function appendToLastMessage(convId: string, content: string) {
    const conv = list.value.find((c) => c.id === convId)
    if (!conv || conv.messages.length === 0) return
    conv.messages[conv.messages.length - 1].content += content
    conv.updatedAt = new Date().toISOString()
    saveToLocal()
  }

  function saveToLocal() {
    localStorage.setItem('conversations', JSON.stringify(list.value))
    localStorage.setItem('active-conversation', JSON.stringify(activeId.value))
  }

  function loadFromLocal() {
    const data = localStorage.getItem('conversations')
    if (data) {
      try { list.value = JSON.parse(data) } catch { /* ignore */ }
    }
    const active = localStorage.getItem('active-conversation')
    if (active) {
      try { activeId.value = JSON.parse(active) } catch { /* ignore */ }
    }
  }

  loadFromLocal()

  return {
    list,
    activeId,
    activeConversation,
    activeMessages,
    createConversation,
    deleteConversation,
    renameConversation,
    setActive,
    addMessage,
    updateMessage,
    appendToLastMessage,
    saveToLocal,
  }
})
