import { apiRequest } from '../lib/api'
import { createResourceService } from './resourceService'

const base = '/api/jobs'

const jobsService = {
  ...createResourceService(base),
  run: id => apiRequest(`${base}/${id}/run`, { method: 'POST' })
}

export default jobsService
