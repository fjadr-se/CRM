import { apiRequest } from '../lib/api'

export function createResourceService(basePath) {
  return {
    list: () => apiRequest(basePath),
    create: payload => apiRequest(basePath, { method: 'POST', body: payload }),
    update: (id, payload) => apiRequest(`${basePath}/${id}`, { method: 'PATCH', body: payload }),
    remove: id => apiRequest(`${basePath}/${id}`, { method: 'DELETE' })
  }
}
