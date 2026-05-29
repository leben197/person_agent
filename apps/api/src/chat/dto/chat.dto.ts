export class ChatMessageDto {
  role: 'user' | 'assistant' | 'system'
  // content 可以是字符串，也可以是 OpenAI Vision 格式的内容数组
  content: string | any[]
}

export class ChatDto {
  messages: ChatMessageDto[]
  model: string
  apiEndpoint: string
  apiKey: string
  temperature?: number
  maxTokens?: number
  enableThinking?: boolean
  reasoningEffort?: 'high' | 'max'
}
