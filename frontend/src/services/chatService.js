import { apiRequest } from '../lib/api'

const chatService = {
  list: channel => apiRequest(`/api/chat?channel=${encodeURIComponent(channel || 'general')}&t=${Date.now()}`),
  send: payload => apiRequest('/api/chat', { method: 'POST', body: payload })
}

export default chatService
