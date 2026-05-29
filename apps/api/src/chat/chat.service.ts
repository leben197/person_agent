import { Injectable } from '@nestjs/common'
import type { ChatDto } from './dto/chat.dto'

/** 处理过的内容块 */
export interface ContentChunk {
  type: 'content' | 'thinking' | 'done' | 'error'
  content?: string
  error?: string
}

@Injectable()
export class ChatService {
  /** 根据模型特性构造请求体 */
  private buildBody(dto: ChatDto): Record<string, any> {
    const model = dto.model.toLowerCase()
    const endpoint = (dto.apiEndpoint || '').toLowerCase()
    // 检测是否为 SenseNova 端点（使用 reasoning_effort 直接参数）
    const isSensenova =
      endpoint.includes('sensenova') || endpoint.includes('token.sensenova.cn')
    // DeepSeek 和 MiMo 系列支持 thinking.type 参数
    const supportsThinkingParam = !isSensenova && (
      model.startsWith('deepseek') || model.startsWith('mimo')
    )
    const enableThinking = dto.enableThinking ?? false

    const body: Record<string, any> = {
      model: dto.model,
      messages: dto.messages,
      stream: true,
      max_tokens: dto.maxTokens ?? 2048,
    }

    if (isSensenova) {
      // SenseNova: reasoning_effort 为顶层参数，值 none/low/medium/high
      body.reasoning_effort = enableThinking
        ? (dto.reasoningEffort === 'max' ? 'high' : (dto.reasoningEffort || 'high'))
        : 'none'
      if (!enableThinking) {
        body.temperature = dto.temperature ?? 0.7
      }
    } else if (supportsThinkingParam) {
      body.thinking = { type: enableThinking ? 'enabled' : 'disabled' }
      if (enableThinking) {
        // 思考模式下不支持 temperature 参数
        body.reasoning_effort = dto.reasoningEffort ?? 'high'
      } else {
        body.temperature = dto.temperature ?? 0.7
      }
    } else {
      body.temperature = dto.temperature ?? 0.7
    }

    return body
  }

  /**
   * 调用 AI 模型 API 并以流式方式返回结果
   * @param dto 对话请求体
   * @param onChunk 回调：每收到一个内容块时触发
   * @param signal 用于中止请求的 AbortSignal
   */
  async streamChat(
    dto: ChatDto,
    onChunk: (chunk: ContentChunk) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const endpoint = dto.apiEndpoint.replace(/\/+$/, '') + '/chat/completions'

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dto.apiKey}`,
        },
        body: JSON.stringify(this.buildBody(dto)),
        signal,
      })

      if (!response.ok) {
        const errText = await response.text().catch(() => '')
        let msg = `HTTP ${response.status}`
        try {
          const err = JSON.parse(errText)
          msg = err.error?.message || msg
        } catch {}
        throw new Error(msg)
      }

      // 读取 SSE 流
      const reader = response.body?.getReader()
      if (!reader) throw new Error('响应体为空')

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || '' // 最后一个不完整的行放回 buffer

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed || !trimmed.startsWith('data:')) continue

          const data = trimmed.slice(5).trim()
          if (data === '[DONE]') {
            onChunk({ type: 'done' })
            return
          }

          try {
            const parsed = JSON.parse(data)
            const reasoning = parsed.choices?.[0]?.delta?.reasoning_content
            const content = parsed.choices?.[0]?.delta?.content
            if (reasoning) {
              onChunk({ type: 'thinking', content: reasoning })
            }
            if (content) {
              onChunk({ type: 'content', content })
            }
          } catch {
            // 忽略无法解析的行
          }
        }
      }

      onChunk({ type: 'done' })
    } catch (err: any) {
      if (err.name === 'AbortError') {
        onChunk({ type: 'done' })
        return
      }
      onChunk({ type: 'error', error: err.message || '未知错误' })
    }
  }
}
