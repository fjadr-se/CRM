import { apiRequest } from '../lib/api'

const filesService = {
  list: () => apiRequest('/api/files'),
  upload: async file => {
    const body = new FormData()
    body.append('file', file)
    return apiRequest('/api/files/upload', { method: 'POST', body })
  },
  remove: id => apiRequest(`/api/files/${id}`, { method: 'DELETE' }),
  downloadUrl: id => `/api/files/${id}/download`
}

export default filesService
