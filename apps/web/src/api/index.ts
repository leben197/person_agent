import axios from 'axios'
import type { ApiResponse, Conversation, KnowledgeItem } from '../types'

const http = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

export const api = {
  getHello() {
    return http.get<string>('/hello')
  },

  // 会话管理
  getConversations() {
    return http.get<ApiResponse<Conversation[]>>('/conversations')
  },
  createConversation(title?: string) {
    return http.post<ApiResponse<Conversation>>('/conversations', { title })
  },
  deleteConversation(id: string) {
    return http.delete<ApiResponse<void>>(`/conversations/${id}`)
  },

  // 知识库
  getKnowledge() {
    return http.get<ApiResponse<KnowledgeItem[]>>('/knowledge')
  },
  createKnowledge(data: Partial<KnowledgeItem>) {
    return http.post<ApiResponse<KnowledgeItem>>('/knowledge', data)
  },
  deleteKnowledge(id: string) {
    return http.delete<ApiResponse<void>>(`/knowledge/${id}`)
  },
}

export default http
