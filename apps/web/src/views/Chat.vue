<script setup lang="ts">
import DOMPurify from 'dompurify'
import { ElMessageBox } from 'element-plus'
import { marked } from 'marked'
import { computed, nextTick, ref, watch } from 'vue'
import { Attachments, Bubble, Conversations, FilesCard, Prompts, Thinking, XSender } from 'vue-element-plus-x'
import TopBar from '../components/TopBar.vue'
import { useConversationsStore } from '../stores/conversations'
import { useSettingsStore } from '../stores/settings'
import type { MessageAttachment } from '../types'

// 配置 marked：支持换行、GFM
marked.use({ breaks: true, gfm: true })

// ========== Stores ==========
const settings = useSettingsStore()
const convStore = useConversationsStore()

// ========== 服务商预设 ==========
interface ProviderPreset {
  id: string
  name: string
  icon: string
  endpoint: string
  needsKey: boolean
  keyPlaceholder: string
  hint: string
  models: string[]
}

const PROVIDERS: ProviderPreset[] = [
  {
    id: 'custom', name: '自定义', icon: '✏️',
    endpoint: '',
    needsKey: true, keyPlaceholder: '输入你的 API Key',
    hint: '支持任意 OpenAI 兼容接口，自行填写端点、Key 和模型名',
    models: [],
  },
  {
    id: 'xiaomi', name: '小米 MiMo', icon: '📱',
    endpoint: 'https://api.xiaomimimo.com/v1',
    needsKey: true, keyPlaceholder: '在 platform.xiaomimimo.com 获取',
    hint: '前往 platform.xiaomimimo.com 注册申请 API Key',
    models: ['mimo-v2.5-pro', 'mimo-v2.5', 'mimo-v2.5-tts', 'mimo-v2-flash', 'mimo-v2-pro', 'mimo-v2-omni'],
  },
  {
    id: 'deepseek', name: 'DeepSeek', icon: '🔍',
    endpoint: 'https://api.deepseek.com/v1',
    needsKey: true, keyPlaceholder: 'sk-xxxxxxxx',
    hint: '前往 platform.deepseek.com 注册申请 API Key',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  {
    id: 'sensenova', name: 'SenseNova (商汤)', icon: '🧠',
    endpoint: 'https://token.sensenova.cn/v1',
    needsKey: true, keyPlaceholder: 'sk-xxxxxxxx',
    hint: '前往 platform.sensenova.cn 注册并申请 API Key（免费额度）',
    models: ['sensenova-6.7-flash-lite', 'deepseek-v4-flash'],
  },
  {
    id: 'openai', name: 'OpenAI', icon: '🤖',
    endpoint: 'https://api.openai.com/v1',
    needsKey: true, keyPlaceholder: 'sk-xxxxxxxx',
    hint: '前往 platform.openai.com 申请 API Key',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'o1', 'o1-mini'],
  },
  {
    id: 'qwen', name: '通义千问', icon: '🌐',
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    needsKey: true, keyPlaceholder: 'sk-xxxxxxxx',
    hint: '前往 dashscope.aliyuncs.com（阿里云百炼）申请 Key',
    models: ['qwen-max', 'qwen-plus', 'qwen-turbo', 'qwen-long', 'qwq-32b'],
  },
  {
    id: 'minimax', name: 'MiniMax', icon: '✨',
    endpoint: 'https://api.minimax.chat/v1',
    needsKey: true, keyPlaceholder: 'eyJhbGci...',
    hint: '前往 api.minimax.chat 申请 Key',
    models: ['MiniMax-Text-01', 'abab7-chat', 'abab6.5s-chat', 'abab6.5-chat'],
  },
  {
    id: 'groq', name: 'Groq', icon: '⚡',
    endpoint: 'https://api.groq.com/openai/v1',
    needsKey: true, keyPlaceholder: 'gsk_xxxxxxxx',
    hint: '免费高速推理，前往 console.groq.com 申请 Key',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'gemma2-9b-it', 'mixtral-8x7b-32768'],
  },
  {
    id: 'ollama', name: '本地 Ollama', icon: '🏠',
    endpoint: 'http://localhost:11434/v1',
    needsKey: false, keyPlaceholder: '（本地无需 Key，填 ollama 即可）',
    hint: '先安装并启动 Ollama（ollama serve），无需 API Key',
    models: ['qwen2.5:7b', 'llama3.2', 'deepseek-r1:7b', 'mistral', 'phi4', 'gemma3:4b'],
  },
]

// ========== 本地状态 ==========
const senderRef = ref<InstanceType<typeof XSender> | null>(null)
const msgScrollRef = ref<HTMLElement | null>(null)
const inputText = ref('')
const isProcessing = ref(false)
const thinkingStatus = ref<'start' | 'thinking' | 'end' | 'error'>('start')
const thinkingExpand = ref(true)
const thinkingContent = ref('')
const showSettings = ref(false)
let abortController: AbortController | null = null

// ========== 文件附件 ==========
interface PendingFile {
  uid: string
  name: string
  size: number
  type: string
  dataUrl?: string
  textContent?: string
}
const pendingFiles = ref<PendingFile[]>([])
const fileInputRef = ref<HTMLInputElement | null>(null)

const pendingFilesItems = computed(() =>
  pendingFiles.value.map(f => ({
    uid: f.uid,
    name: f.name,
    fileSize: f.size,
    status: 'done' as const,
    url: f.dataUrl,
    showDelIcon: true,
  }))
)

function triggerFileUpload() {
  fileInputRef.value?.click()
}

async function onFileInputChange(event: Event) {
  const input = event.target as HTMLInputElement
  if (!input.files) return
  for (const file of Array.from(input.files)) {
    const uid = `att-${Date.now()}-${Math.random().toString(36).slice(2)}`
    const att: PendingFile = { uid, name: file.name, size: file.size, type: file.type }
    if (file.type.startsWith('image/')) {
      att.dataUrl = await readAsDataUrl(file)
    } else if (
      file.type.startsWith('text/') ||
      /\.(txt|md|json|csv|xml|yaml|yml|js|ts|py|html|css|log)$/i.test(file.name)
    ) {
      att.textContent = await readAsText(file)
    } else {
      att.dataUrl = await readAsDataUrl(file)
    }
    pendingFiles.value.push(att)
  }
  // 重置 input，以便下次选择相同文件也能触发
  input.value = ''
}

function removeAttachment(info: any) {
  const uid = info?.uid ?? info
  const idx = pendingFiles.value.findIndex(f => f.uid === uid)
  if (idx !== -1) pendingFiles.value.splice(idx, 1)
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = e => resolve(e.target!.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = e => resolve(e.target!.result as string)
    reader.onerror = reject
    reader.readAsText(file)
  })
}

// ========== 思考模式 ==========
const enableThinking = ref(false)
const reasoningEffort = ref<'high' | 'max'>('high')

// 支持手动开/关思考模式的模型关键词
const THINKING_TOGGLE_PATTERNS = [
  'deepseek-chat',   // DeepSeek V3
  'deepseek-v4',     // DeepSeek V4
  'mimo-v2',         // XiaoMi MiMo V2 全系列
  'mimo-v2.5',       // XiaoMi MiMo V2.5
  'qwen3',           // Qwen3 系列
  'sensenova',       // SenseNova（reasoning_effort 参数）
]
// 始终处于思考状态、不可关闭的模型
const ALWAYS_THINKING_PATTERNS = [
  'deepseek-reasoner',  // DeepSeek R1
  '/o1',               // OpenAI o1
  '/o3',               // OpenAI o3
  'qwq',               // Qwen QwQ
]

const thinkingToggleSupported = computed(() => {
  const model = settings.saved.model.toLowerCase()
  return THINKING_TOGGLE_PATTERNS.some(p => model.includes(p.toLowerCase()))
})

const alwaysThinking = computed(() => {
  const model = settings.saved.model.toLowerCase()
  return ALWAYS_THINKING_PATTERNS.some(p => model.includes(p.replace('/', '').toLowerCase()))
})

// ========== 计算属性 ==========
/** Sidebar 对话列表项 */
const sidebarItems = computed(() =>
  convStore.list.map(c => ({ key: c.id, label: c.title })),
)

/** 当前对话的消息 */
const messages = computed(() => convStore.activeConversation?.messages ?? [])

/** 当前活跃的对话 ID（传给 Conversations 组件） */
const activeKey = computed(() => convStore.activeId ?? undefined)

// ========== 自动创建首个对话 ==========
if (convStore.list.length === 0) {
  convStore.createConversation()
}

// ========== 设置 ==========
const selectedProviderId = ref('')
const settingsModel = ref(settings.saved.model)
const settingsEndpoint = ref(settings.saved.apiEndpoint)
const settingsKey = ref(settings.saved.apiKey)

const selectedProvider = computed(() =>
  PROVIDERS.find(p => p.id === selectedProviderId.value) ?? null,
)

const currentProviderModels = computed(() =>
  selectedProvider.value?.models ?? [],
)

function applyPreset(p: ProviderPreset) {
  selectedProviderId.value = p.id
  settingsEndpoint.value = p.endpoint
  if (p.models.length > 0) settingsModel.value = p.models[0]
  if (!p.needsKey) {
    settingsKey.value = 'ollama'
  } else {
    // 回填之前保存过的 Key（若有），否则清空等待用户输入
    settingsKey.value = settings.providerKeys[p.id] ?? ''
  }
}

function openSettings() {
  settingsModel.value = settings.saved.model
  settingsEndpoint.value = settings.saved.apiEndpoint
  settingsKey.value = settings.saved.apiKey
  // 尝试从当前 endpoint 自动匹配服务商（跳过自定义）
  const matched = PROVIDERS.find(p =>
    p.id !== 'custom' && settingsEndpoint.value && p.endpoint &&
    settingsEndpoint.value.startsWith(p.endpoint.slice(0, p.endpoint.indexOf('/v1'))),
  )
  selectedProviderId.value = matched?.id ?? 'custom'
  // 将当前正在使用的 Key 同步到 providerKeys（以便绿点正确显示）
  if (selectedProviderId.value && settingsKey.value) {
    settings.providerKeys[selectedProviderId.value] = settingsKey.value
  }
  showSettings.value = true
}

function saveSettings() {
  // 将 Key 按服务商缓存，下次切换时自动回填
  if (selectedProviderId.value && settingsKey.value) {
    settings.providerKeys[selectedProviderId.value] = settingsKey.value
    settings.saveToLocal()
  }
  settings.updateConfig({
    model: settingsModel.value,
    apiEndpoint: settingsEndpoint.value,
    apiKey: settingsKey.value,
  })
  showSettings.value = false
}

// ========== 自动滚动 ==========
function scrollToBottom() {
  nextTick(() => {
    if (msgScrollRef.value) {
      msgScrollRef.value.scrollTop = msgScrollRef.value.scrollHeight
    }
  })
}
// 新消息时自动滚到底
watch(() => messages.value.length, scrollToBottom)

// ========== Markdown 渲染 ==========
function renderMarkdown(text: string): string {
  if (!text) return ''
  const html = marked.parse(text, { async: false }) as string
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } })
}

// ========== API 消息构建（支持附件） ==========
function buildApiContent(content: string, attachments?: MessageAttachment[]): any {
  if (!attachments?.length) return content
  const parts: any[] = []
  for (const att of attachments) {
    if (att.type.startsWith('image/') && att.dataUrl) {
      parts.push({ type: 'image_url', image_url: { url: att.dataUrl } })
    } else if (att.textContent) {
      parts.push({ type: 'text', text: `[文件: ${att.name}]\n${att.textContent}` })
    }
  }
  if (content) parts.push({ type: 'text', text: content })
  return parts.length === 1 && parts[0].type === 'text' ? parts[0].text : parts
}

// ========== Bubble 角色配置 ==========
function bubblePlacement(role: string) { return role === 'user' ? 'end' : 'start' }
function avatarIcon(role: string) { return role === 'user' ? 'fa-solid fa-user' : 'fa-solid fa-robot' }
function avatarBg(role: string) {
  return role === 'user'
    ? { background: '#E8F0FF', color: '#165DFF' }
    : { background: 'linear-gradient(135deg, #165DFF, #4080FF)', color: '#fff' }
}

// ========== Prompts ==========
const promptItems = [
  { key: 'study', label: '制定学习计划', icon: 'book' },
  { key: 'cat', label: '猫咪护理知识', icon: 'cat' },
  { key: 'schedule', label: '日程安排', icon: 'calendar-days' },
  { key: 'travel', label: '出行规划', icon: 'plane' },
  { key: 'family', label: '家人联系提醒', icon: 'heart' },
  { key: 'skill', label: '技能学习建议', icon: 'book-open' },
]

const promptTexts: Record<string, string> = {
  study: '帮我制定一份今天的高效学习计划，列出优先级和时间安排。',
  cat: '养猫日常护理需要注意什么？包括喂食、健康、行为等方面。',
  schedule: '帮我规划一下今天的工作安排，按优先级排序。',
  travel: '帮我规划一次周末短途出行，包括目的地推荐和注意事项。',
  family: '提醒我定期与家人联系，并给出一些关心家人的建议。',
  skill: '我想学习新技能，有什么推荐的学习路径和方法？',
}

// ========== Conversations 事件 ==========
function onConversationChange(item: { key: string }) {
  if (abortController) abortController.abort()
  isProcessing.value = false
  thinkingStatus.value = 'start'
  convStore.setActive(item.key)
}

async function onMenuCommand(command: any, item: { key: string; label: string }) {
  const cmdKey = typeof command === 'string' ? command : (command as any)?.key || ''
  if (cmdKey === 'rename') {
    try {
      const { value } = await ElMessageBox.prompt('请输入新标题', '重命名', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputValue: item.label,
        inputPlaceholder: '对话标题',
      })
      if (value) convStore.renameConversation(item.key, value)
    } catch { /* 用户取消 */ }
  } else if (cmdKey === 'delete') {
    try {
      await ElMessageBox.confirm('确定删除这个对话？', '删除确认', {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning',
      })
      convStore.deleteConversation(item.key)
    } catch { /* 用户取消 */ }
  }
}

// ========== SSE 流式请求 ==========
async function streamChat(
  apiMessages: { role: string; content: any }[],
  onChunk: (text: string) => void,
  onThinkingChunk: (text: string) => void,
  onError: (err: string) => void,
  signal: AbortSignal,
) {
  const endpoint = settings.saved.apiEndpoint
  const key = settings.saved.apiKey
  if (!endpoint || !key) {
    onError('请先在设置中配置 API 地址和 Key')
    return
  }

  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: apiMessages,
      model: settings.saved.model,
      apiEndpoint: endpoint,
      apiKey: key,
      temperature: settings.saved.temperature,
      maxTokens: settings.saved.maxTokens,
      enableThinking: enableThinking.value,
      reasoningEffort: reasoningEffort.value,
    }),
    signal,
  })

  if (!response.ok) {
    const errText = await response.text().catch(() => '')
    throw new Error(`请求失败 (${response.status})${errText ? ': ' + errText : ''}`)
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error('响应体为空')

  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || !trimmed.startsWith('data:')) continue
      const data = trimmed.slice(5).trim()
      if (data === '[DONE]') return
      try {
        const parsed = JSON.parse(data)
        if (parsed.type === 'thinking' && parsed.content) onThinkingChunk(parsed.content)
        else if (parsed.type === 'content' && parsed.content) onChunk(parsed.content)
        else if (parsed.type === 'error') throw new Error(parsed.error)
      } catch (e: any) { if (!e.message?.includes('JSON')) throw e }
    }
  }
}

// ========== 输入变化 ==========
function onInputChange() {
  const sender = senderRef.value as any
  if (!sender) return
  inputText.value = sender.getModelValue()?.text ?? ''
}

// ========== 提交消息 ==========
async function onSubmit() {
  // submit 时优先用 @change 缓存的值，若为空则再尝试实时读取
  const sender = senderRef.value as any
  if (!sender) return
  const text = (inputText.value || sender.getModelValue()?.text || '').trim()
  const attachments = [...pendingFiles.value]
  if (!text && !attachments.length || isProcessing.value) return

  // 确保有活跃对话
  if (!convStore.activeId) convStore.createConversation()
  const convId = convStore.activeId!

  // 清除待发送文件
  pendingFiles.value = []

  // 添加到 store（带附件元数据）
  convStore.addMessage(convId, {
    id: `user-${Date.now()}`,
    role: 'user',
    content: text,
    attachments: attachments.map(a => ({
      uid: a.uid,
      name: a.name,
      size: a.size,
      type: a.type,
      dataUrl: a.type.startsWith('image/') ? a.dataUrl : undefined,
      textContent: a.textContent,
    })),
    createdAt: new Date().toISOString(),
  })

  // 如果是新对话的第一条消息，用消息文本作为标题
  const conv = convStore.activeConversation
  if (conv && conv.messages.length === 1) {
    const title = text.length > 20 ? text.slice(0, 20) + '…' : text
    convStore.renameConversation(convId, title)
  }

  inputText.value = ''
  sender.clear()
  isProcessing.value = true
  thinkingStatus.value = 'thinking'
  thinkingContent.value = '正在思考...'
  thinkingExpand.value = true
  await nextTick()

  // 创建空 AI 消息
  const aiMsgId = `ai-${Date.now()}`
  convStore.addMessage(convId, {
    id: aiMsgId,
    role: 'assistant',
    content: '',
    createdAt: new Date().toISOString(),
    status: 'streaming',
  })

  // 构建消息历史（含附件内容）
  const apiMessages: Array<{ role: 'user' | 'assistant' | 'system'; content: any }> = [
    { role: 'system', content: settings.saved.systemPrompt },
  ]
  const msgs = convStore.activeConversation?.messages ?? []
  for (const m of msgs) {
    if (m.id === aiMsgId || (!m.content && !m.attachments?.length)) continue
    apiMessages.push({
      role: m.role,
      content: buildApiContent(m.content, m.attachments),
    })
  }

  abortController = new AbortController()
  let hasError = false
  let reasoningBuffer = ''

  try {
    await streamChat(
      apiMessages,
      (chunk) => {
        convStore.appendToLastMessage(convId, chunk)
        scrollToBottom()
        // 有内容倒出后，更换思考状态提示
        if (!reasoningBuffer) thinkingContent.value = '正在生成回复...'
      },
      (thinkingChunk) => {
        // 追加推理过程到 Thinking 组件
        reasoningBuffer += thinkingChunk
        thinkingContent.value = reasoningBuffer
      },
      (err) => {
        hasError = true
        thinkingStatus.value = 'error'
        thinkingContent.value = err
        convStore.updateMessage(convId, aiMsgId, {
          content: `❌ ${err}`,
          status: 'error',
        })
      },
      abortController.signal,
    )
    if (!hasError) {
      thinkingStatus.value = 'end'
      convStore.updateMessage(convId, aiMsgId, { status: 'done' })
    }
  } catch (err: any) {
    hasError = true
    if (err.name === 'AbortError') {
      thinkingContent.value = '已停止生成'
    } else {
      thinkingStatus.value = 'error'
      thinkingContent.value = err.message || '请求失败'
      convStore.updateMessage(convId, aiMsgId, {
        content: convStore.activeConversation?.messages.slice(-1)[0]?.content || `❌ ${err.message}`,
        status: 'error',
      })
    }
  } finally {
    isProcessing.value = false
    abortController = null
  }
}

/** 取消请求 */
function onCancel() {
  if (abortController) abortController.abort()
}

/** 点击建议填充到输入框 */
function onPromptClick(item: any) {
  const sender = senderRef.value as any
  if (sender) {
    sender.setText(promptTexts[item.key] || '')
    sender.focus?.('end')
  }
}

/** 新建对话 */
function newConversation() {
  if (abortController) abortController.abort()
  isProcessing.value = false
  thinkingStatus.value = 'start'
  convStore.createConversation()
}
</script>

<template>
  <div class="h-screen flex bg-bg-page">
    <!-- ================ Conversations 侧边栏 ================ -->
    <div class="w-[260px] shrink-0 border-r border-border-light bg-white flex flex-col">
      <!-- 侧边栏顶部：与 TopBar 等高对齐 -->
      <div class="h-16 shrink-0 border-b border-border-light flex items-center px-3">
        <button
          class="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-border-light bg-bg-page hover:bg-primary/5 hover:border-primary/30 text-text-secondary text-sm transition-colors"
          @click="newConversation"
        >
          <i class="fa-solid fa-plus text-xs"></i>新对话
        </button>
      </div>
      <!-- 对话列表 -->
      <Conversations
        :items="sidebarItems"
        :active="activeKey"
        :show-built-in-menu="true"
        :show-built-in-menu-type="'hover'"
        class="flex-1 overflow-y-auto px-2"
        style="--conversation-item-radius: 8px;"
        @change="onConversationChange"
        @menu-command="onMenuCommand"
      >
        <template #label="{ item }">
          <span class="text-sm truncate">{{ item.label }}</span>
        </template>
      </Conversations>
    </div>

    <!-- ================ 主内容区 ================ -->
    <div class="flex-1 flex flex-col min-w-0">
      <TopBar
        title="AI 智能助手"
        :show-new-chat="messages.length > 0"
        @toggle-settings="openSettings"
        @new-chat="newConversation"
      />

      <div class="flex-1 flex flex-col min-h-0">
        <!-- ===== 欢迎页 ===== -->
        <div v-if="messages.length === 0" class="flex-1 flex flex-col items-center justify-center select-none px-6">
          <div class="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center text-white text-4xl mb-6 shadow-lg shadow-primary/20">
            <i class="fa-solid fa-robot"></i>
          </div>
          <h1 class="text-2xl font-bold text-text-primary mb-2">你好！我是你的 AI 助手</h1>
          <p class="text-text-tertiary text-sm mb-8 text-center max-w-md leading-relaxed">
            我可以帮你制定学习计划、提供猫咪护理建议、规划行程安排……<br />试试下面这些示例，或直接输入你的问题
          </p>
          <!-- Prompts 提示集 -->
          <Prompts
            title="试试这些"
            :items="promptItems"
            :wrap="true"
            :item-style="{ minWidth: '140px' }"
            style="max-width: 520px;"
            @item-click="onPromptClick"
          >
            <template #icon="{ item }">
              <i :class="'fa-solid fa-' + item.icon" style="font-size:14px;"></i>
            </template>
            <template #label="{ item }">
              <span class="text-xs">{{ item.label }}</span>
            </template>
          </Prompts>
        </div>

        <!-- ===== 对话消息区 ===== -->
        <div v-else ref="msgScrollRef" class="flex-1 overflow-y-auto px-4 py-6">
          <div class="max-w-4xl mx-auto">
            <!-- Thinking 思考状态 -->
            <Thinking
              v-if="isProcessing"
              v-model="thinkingExpand"
              :status="thinkingStatus"
              :content="thinkingContent"
              :auto-collapse="true"
              :button-width="'140px'"
              :max-width="'100%'"
              background-color="#F0F5FF"
              color="#165DFF"
              class="mb-4"
            />
            <!-- Bubble 消息列表 -->
            <div class="flex flex-col gap-4">
              <Bubble
                v-for="(msg, idx) in messages"
                :key="msg.id"
                :placement="bubblePlacement(msg.role)"
                :variant="msg.role === 'user' ? 'filled' : 'borderless'"
                :max-width="'80%'"
                :class="msg.role === 'user' ? 'bubble-user' : 'bubble-ai'"
              >
                <!-- 头像 -->
                <template #avatar>
                  <div
                    class="w-8 h-8 rounded-full flex items-center justify-center text-xs shrink-0"
                    :style="avatarBg(msg.role)"
                  >
                    <i :class="avatarIcon(msg.role)"></i>
                  </div>
                </template>
                <!-- 消息内容 -->
                <template #content>
                  <!-- AI 消息：Markdown 渲染 -->
                  <div v-if="msg.role === 'assistant'" class="bubble-content text-sm leading-relaxed markdown-body">
                    <div v-html="renderMarkdown(msg.content)"></div>
                    <span
                      v-if="isProcessing && idx === messages.length - 1"
                      class="typewriter-cursor"
                    >▍</span>
                  </div>
                  <!-- 用户消息：纯文本 + 文件卡片 -->
                  <div v-else class="bubble-content text-sm leading-relaxed">
                    <!-- 附件预览 -->
                    <div v-if="msg.attachments?.length" class="flex flex-wrap gap-2 mb-2">
                      <FilesCard
                        v-for="att in msg.attachments"
                        :key="att.uid"
                        :uid="att.uid"
                        :name="att.name"
                        :file-size="att.size"
                        status="done"
                        :url="att.dataUrl"
                        :show-del-icon="false"
                      />
                    </div>
                    <div v-if="msg.content" class="whitespace-pre-wrap">{{ msg.content }}</div>
                  </div>
                </template>
              </Bubble>
            </div>
          </div>
        </div>

        <!-- ===== 底部输入区 ===== -->
        <div class="shrink-0 border-t border-border-light bg-white px-4 py-3">
          <div class="max-w-4xl mx-auto">
            <!-- Prompts 快捷提示（对话中） -->
            <Prompts
              v-if="messages.length > 0 && !isProcessing"
              :items="promptItems"
              :wrap="true"
              style="margin-bottom: 8px;"
              @item-click="onPromptClick"
            >
              <template #icon="{ item }">
                <i :class="'fa-solid fa-' + item.icon" style="font-size:13px;"></i>
              </template>
            </Prompts>
            <!-- 文件附件预览 -->
            <div v-if="pendingFiles.length > 0" class="mb-2">
              <Attachments
                :items="pendingFilesItems"
                :hide-upload="true"
                @delete-card="removeAttachment"
              />
            </div>
            <!-- 工具栏：文件上传 + 思考模式 -->
            <div class="flex items-center gap-2 mb-2">
              <!-- 文件上传按钮 -->
              <button
                class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border border-border-light text-text-disabled hover:text-text-secondary hover:border-gray-300 transition-all select-none"
                title="上传文件或图片"
                @click="triggerFileUpload"
              >
                <i class="fa-solid fa-paperclip text-[11px]"></i>
                上传文件
              </button>
              <!-- 思考模式按钮区 （仅支持时显示）-->
              <template v-if="thinkingToggleSupported || alwaysThinking">
              <!-- 可切换：深度思考按钮 -->
              <button
                v-if="thinkingToggleSupported"
                class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-all select-none"
                :class="enableThinking
                  ? 'border-primary bg-primary/10 text-primary font-medium'
                  : 'border-border-light text-text-disabled hover:text-text-secondary hover:border-gray-300'"
                :title="enableThinking ? '点击关闭深度思考' : '点击开启深度思考'"
                @click="enableThinking = !enableThinking"
              >
                <i class="fa-solid fa-brain text-[11px]"></i>
                深度思考
                <span v-if="enableThinking" class="ml-0.5 opacity-70">✓</span>
              </button>
              <!-- 推理强度选择（仅思考开启时显示） -->
              <div v-if="enableThinking && thinkingToggleSupported" class="flex items-center gap-1">
                <button
                  v-for="e in (['high', 'max'] as const)"
                  :key="e"
                  class="px-2 py-0.5 rounded text-[11px] border transition-colors"
                  :class="reasoningEffort === e
                    ? 'border-primary/60 bg-primary/5 text-primary'
                    : 'border-border-light text-text-disabled hover:text-text-secondary'"
                  :title="e === 'high' ? '标准强度' : '最高强度（更慢更深）'"
                  @click="reasoningEffort = e"
                >{{ e }}</button>
              </div>
              <!-- 始终思考的模型标记 -->
              <span
                v-if="alwaysThinking"
                class="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full"
              >
                <i class="fa-solid fa-lightbulb text-[10px]"></i>
                深度思考已内置
              </span>
              </template>
            </div>
            <!-- 隐藏的文件选择 input -->
            <input ref="fileInputRef" type="file" multiple class="hidden" @change="onFileInputChange" />
            <XSender
              ref="senderRef"
              placeholder="输入你的问题..."
              :loading="isProcessing"
              :clearable="true"
              submit-type="enter"
              @change="onInputChange"
              @submit="onSubmit"
              @cancel="onCancel"
            />
            <p class="text-xs text-text-disabled text-center mt-2">
              <i class="fa-regular fa-keyboard mr-1"></i>Enter 发送
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 设置弹窗 ===== -->
    <ElDialog v-model="showSettings" title="⚙️ Agent 设置" width="580px" :close-on-click-modal="true">
      <div class="space-y-5">
        <!-- 服务商预设选择 -->
        <div>
          <label class="block text-sm font-medium text-text-secondary mb-2">选择服务商</label>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="p in PROVIDERS"
              :key="p.id"
              class="relative flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm transition-all"
              :class="selectedProviderId === p.id
                ? 'border-primary bg-primary/5 text-primary font-medium'
                : 'border-border-light hover:border-primary/40 hover:bg-gray-50 text-text-secondary'"
              @click="applyPreset(p)"
            >
              <span class="text-base">{{ p.icon }}</span>
              <span class="truncate">{{ p.name }}</span>
              <!-- 已配置 Key 的绿点指示 -->
              <span
                v-if="p.needsKey && settings.providerKeys[p.id]"
                class="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-green-500"
                title="已保存 Key"
              ></span>
            </button>
          </div>
          <!-- 当前服务商提示 -->
          <p v-if="selectedProvider" class="text-xs text-primary/80 mt-2 flex items-start gap-1">
            <i class="fa-solid fa-circle-info mt-0.5 shrink-0"></i>
            {{ selectedProvider.hint }}
          </p>
        </div>

        <ElDivider class="!my-0" />

        <!-- API 地址 -->
        <div>
          <label class="block text-sm font-medium text-text-secondary mb-1.5">
            <i class="fa-solid fa-link mr-1"></i>API 地址
          </label>
          <ElInput v-model="settingsEndpoint" placeholder="https://api.openai.com/v1" />
          <p class="text-xs text-text-disabled mt-1">兼容 OpenAI 格式的端点，可填服务商地址或自建中转</p>
        </div>

        <!-- 模型名称 -->
        <div>
          <label class="block text-sm font-medium text-text-secondary mb-1.5">
            <i class="fa-solid fa-brain mr-1"></i>模型
          </label>
          <ElInput
            v-model="settingsModel"
            placeholder="输入或从预设选择模型名"
            :list="'model-datalist-' + selectedProviderId"
          />
          <!-- 当前服务商的常用模型快捷选择 -->
          <div v-if="currentProviderModels.length" class="flex flex-wrap gap-1.5 mt-2">
            <button
              v-for="m in currentProviderModels"
              :key="m"
              class="px-2 py-0.5 rounded text-xs border transition-colors"
              :class="settingsModel === m
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-border-light text-text-disabled hover:border-primary/40 hover:text-text-secondary'"
              @click="settingsModel = m"
            >
              {{ m }}
            </button>
          </div>
          <p v-else class="text-xs text-text-disabled mt-1">直接输入模型名，如 gpt-4o、qwen-max 等</p>
        </div>

        <!-- API Key -->
        <div>
          <label class="block text-sm font-medium text-text-secondary mb-1.5">
            <i class="fa-solid fa-key mr-1"></i>API Key
            <span v-if="selectedProvider && !selectedProvider.needsKey" class="ml-1 text-xs font-normal text-green-600">（本地模式无需 Key）</span>
          </label>
          <ElInput
            v-model="settingsKey"
            :type="selectedProvider && !selectedProvider.needsKey ? 'text' : 'password'"
            :placeholder="selectedProvider?.keyPlaceholder ?? 'sk-...'"
            :show-password="!selectedProvider || selectedProvider.needsKey"
            :disabled="selectedProvider ? !selectedProvider.needsKey : false"
          />
          <p class="text-xs text-text-disabled mt-1">密钥仅保存在本地，通过后端代理转发，不会上传</p>
        </div>
      </div>
      <template #footer>
        <ElButton @click="showSettings = false">取消</ElButton>
        <ElButton type="primary" @click="saveSettings">保存并生效</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style scoped>
/* ===== Typewriter 光标闪烁 ===== */
.typewriter-cursor {
  display: inline-block;
  color: #165DFF;
  font-weight: bold;
  animation: cursor-blink 1s step-end infinite;
  margin-left: 1px;
}
@keyframes cursor-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

/* ===== AI 消息 Markdown 样式 ===== */
:deep(.bubble-ai .markdown-body) {
  font-size: 14px;
  line-height: 1.7;
  color: #1a1a2e;
  word-break: break-word;
}
:deep(.bubble-ai .markdown-body p) { margin: 0 0 8px; }
:deep(.bubble-ai .markdown-body p:last-child) { margin-bottom: 0; }
:deep(.bubble-ai .markdown-body h1,
       .bubble-ai .markdown-body h2,
       .bubble-ai .markdown-body h3) {
  font-weight: 600;
  margin: 12px 0 6px;
  line-height: 1.4;
}
:deep(.bubble-ai .markdown-body h1) { font-size: 1.15em; }
:deep(.bubble-ai .markdown-body h2) { font-size: 1.05em; }
:deep(.bubble-ai .markdown-body h3) { font-size: 0.97em; }
:deep(.bubble-ai .markdown-body ul,
       .bubble-ai .markdown-body ol) {
  padding-left: 1.4em;
  margin: 6px 0;
}
:deep(.bubble-ai .markdown-body li) { margin: 2px 0; }
:deep(.bubble-ai .markdown-body code) {
  background: rgba(22, 93, 255, 0.06);
  border-radius: 4px;
  padding: 1px 5px;
  font-size: 12.5px;
  font-family: 'Fira Code', 'Courier New', monospace;
}
:deep(.bubble-ai .markdown-body pre) {
  background: #f6f8fc;
  border-radius: 8px;
  padding: 12px 14px;
  overflow-x: auto;
  margin: 8px 0;
}
:deep(.bubble-ai .markdown-body pre code) {
  background: none;
  padding: 0;
  font-size: 12.5px;
}
:deep(.bubble-ai .markdown-body blockquote) {
  border-left: 3px solid #165DFF40;
  margin: 8px 0;
  padding: 4px 12px;
  color: #555;
  background: #f8f9ff;
  border-radius: 0 6px 6px 0;
}
:deep(.bubble-ai .markdown-body a) {
  color: #165DFF;
  text-decoration: underline;
}
:deep(.bubble-ai .markdown-body table) {
  border-collapse: collapse;
  width: 100%;
  margin: 8px 0;
  font-size: 13px;
}
:deep(.bubble-ai .markdown-body th,
       .bubble-ai .markdown-body td) {
  border: 1px solid #e0e6f0;
  padding: 5px 10px;
}
:deep(.bubble-ai .markdown-body th) {
  background: #f0f5ff;
  font-weight: 600;
}
:deep(.bubble-ai .markdown-body hr) {
  border: none;
  border-top: 1px solid #e8edf5;
  margin: 10px 0;
}

/* ===== Bubble 样式 ===== */
:deep(.bubble-user .el-bubble__content) {
  background: linear-gradient(135deg, #165DFF, #4080FF) !important;
  color: #fff !important;
  border-radius: 16px 4px 16px 16px !important;
  padding: 10px 16px !important;
  font-size: 14px !important;
  line-height: 1.65 !important;
}

:deep(.bubble-ai .el-bubble__content) {
  background: #fff !important;
  color: #1a1a2e !important;
  border-radius: 4px 16px 16px 16px !important;
  padding: 10px 16px !important;
  font-size: 14px !important;
  line-height: 1.65 !important;
  box-shadow: 0 1px 4px rgba(0,0,0,0.06) !important;
}

/* ===== Conversations 侧边栏微调 ===== */
:deep(.el-conversations) {
  --conversation-item-radius: 8px;
}
</style>
