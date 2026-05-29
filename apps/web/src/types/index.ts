// ===== 消息附件类型 =====
export interface MessageAttachment {
  uid: string
  name: string
  size: number
  type: string       // MIME type
  dataUrl?: string   // base64 data URL (images)
  textContent?: string // 文本文件内容
}

// ===== 消息类型 =====
export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: string
  status?: 'sending' | 'streaming' | 'done' | 'error'
  tokens?: number
  attachments?: MessageAttachment[]
}

// ===== 会话类型 =====
export interface Conversation {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  messages: Message[]
  model: string
  systemPrompt: string
}

// ===== Agent 配置 =====
export interface AgentConfig {
  apiEndpoint: string
  apiKey: string
  model: string
  systemPrompt: string
  temperature: number
  maxTokens: number
  topP: number
}

// ===== 个人资料 =====
export interface PersonalInfo {
  name: string
  pets: PetInfo[]
  family: FamilyMember[]
  habits: string[]
  dailySchedule: string
}

export interface PetInfo {
  name: string
  type: string
  breed: string
  age: number
  notes: string
}

export interface FamilyMember {
  name: string
  relation: string
  contactInterval: string
  notes: string
}

// ===== 知识库 =====
export interface KnowledgeItem {
  id: string
  title: string
  content: string
  category: string
  createdAt: string
  fileType?: string
  fileSize?: number
}

// ===== 流式响应 =====
export interface StreamChunk {
  content: string
  done: boolean
  error?: string
}

// ===== API 响应 =====
export interface ApiResponse<T = unknown> {
  code: number
  data: T
  message: string
}
