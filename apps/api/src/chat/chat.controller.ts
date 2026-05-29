import { Body, Controller, Post, Req, Res } from '@nestjs/common'
import type { Request, Response } from 'express'
import { ChatService } from './chat.service'
import type { ChatDto } from './dto/chat.dto'

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  /**
   * POST /api/chat
   * 流式对话接口，返回 SSE (Server-Sent Events) 格式
   */
  @Post()
  async chat(
    @Body() dto: ChatDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // 设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no') // 禁用 nginx 缓冲
    res.flushHeaders()

    // 创建 AbortController，客户端断开连接时中止 AI 请求
    const controller = new AbortController()

    req.on('close', () => {
      controller.abort()
    })

    try {
      await this.chatService.streamChat(
        dto,
        (chunk) => {
          if (chunk.type === 'done') {
            res.write('data: [DONE]\n\n')
            res.end()
          } else if (chunk.type === 'error') {
            res.write(`data: ${JSON.stringify({ type: 'error', error: chunk.error })}\n\n`)
            res.end()
          } else {
            res.write(`data: ${JSON.stringify({ type: 'content', content: chunk.content })}\n\n`)
          }
        },
        controller.signal,
      )
    } catch (err: any) {
      res.write(`data: ${JSON.stringify({ type: 'error', error: err.message })}\n\n`)
      res.end()
    }
  }
}
