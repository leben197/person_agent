import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Message } from '../types'
import { useConversationsStore } from './conversations'
import { useSettingsStore } from './settings'

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

export const useChatStore = defineStore('chat', () => {
  const isStreaming = ref(false)
  const abortController = ref<AbortController | null>(null)

  async function sendMessage(content: string) {
    const conversations = useConversationsStore()
    const settings = useSettingsStore()

    // 确保有活跃会话
    let convId = conversations.activeId
    if (!convId) {
      conversations.createConversation()
      convId = conversations.activeId!
    }

    // 添加用户消息
    const userMsg: Message = {
      id: generateId(),
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
      status: 'done',
    }
    conversations.addMessage(convId, userMsg)

    // 创建 AI 消息占位
    const aiMsg: Message = {
      id: generateId(),
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      status: 'streaming',
    }
    conversations.addMessage(convId, aiMsg)

    // 构建消息列表（包含系统提示词和历史）
    const systemPrompt = settings.saved.systemPrompt
    const personalContext = buildPersonalContext(settings)
    const fullSystemPrompt = systemPrompt + (personalContext ? `\n\n## 用户个人信息\n${personalContext}` : '')

    const messages = [
      { role: 'system', content: fullSystemPrompt },
      ...conversations.activeMessages
        .filter((m) => m.id !== aiMsg.id && m.status === 'done')
        .map((m) => ({ role: m.role, content: m.content })),
    ]

    // 发起流式请求
    isStreaming.value = true
    abortController.value = new AbortController()

    try {
      const endpoint = settings.saved.apiEndpoint || 'https://api.openai.com/v1/chat/completions'
      const apiKey = settings.saved.apiKey

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: settings.saved.model,
          messages,
          temperature: settings.saved.temperature,
          max_tokens: settings.saved.maxTokens,
          top_p: settings.saved.topP,
          stream: true,
        }),
        signal: abortController.value.signal,
      })

      if (!response.ok) {
        throw new Error(`API 错误: ${response.status} ${response.statusText}`)
      }

      const reader = response.body!.getReader()
      const decoder = new TextDecoder()
      let fullContent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n').filter((l) => l.startsWith('data: '))

        for (const line of lines) {
          const data = line.slice(6)
          if (data === '[DONE]') continue

          try {
            const parsed = JSON.parse(data)
            const delta = parsed.choices?.[0]?.delta?.content || ''
            fullContent += delta
            conversations.updateMessage(convId, aiMsg.id, { content: fullContent })
          } catch {
            // 跳过解析错误
          }
        }
      }

      conversations.updateMessage(convId, aiMsg.id, { content: fullContent, status: 'done' })
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        conversations.updateMessage(convId, aiMsg.id, { status: 'done' })
      } else {
        const errorMsg = err instanceof Error ? err.message : '请求失败'
        conversations.updateMessage(convId, aiMsg.id, {
          content: `❌ ${errorMsg}`,
          status: 'error',
        })
      }
    } finally {
      isStreaming.value = false
      abortController.value = null
    }
  }

  function stopGeneration() {
    abortController.value?.abort()
    isStreaming.value = false
  }

  function buildPersonalContext(settings: ReturnType<typeof useSettingsStore>): string {
    const parts: string[] = []
    const info = settings.personalInfo

    if (info.name) parts.push(`- 姓名：${info.name}`)
    if (info.dailySchedule) parts.push(`- 日常安排：${info.dailySchedule}`)
    if (info.habits.length) parts.push(`- 习惯：${info.habits.join('、')}`)

    if (info.pets.length) {
      const petStr = info.pets
        .map((p) => `${p.name}（${p.type}，${p.breed}，${p.age}岁）${p.notes ? `- ${p.notes}` : ''}`)
        .join('；')
      parts.push(`- 宠物：${petStr}`)
    }

    if (info.family.length) {
      const familyStr = info.family
        .map((f) => `${f.relation} ${f.name}${f.contactInterval ? `（建议联系频率：${f.contactInterval}）` : ''}`)
        .join('；')
      parts.push(`- 家人：${familyStr}`)
    }

    return parts.join('\n')
  }

  return {
    isStreaming,
    sendMessage,
    stopGeneration,
  }
})
