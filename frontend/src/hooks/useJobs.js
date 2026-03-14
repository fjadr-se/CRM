import { useState } from 'react'
import jobsService from '../services/jobsService'
import useCrudResource from './useCrudResource'

export default function useJobs() {
  const { items, loadItems, createItem, updateItem, deleteItem } = useCrudResource(jobsService)
  const [runningId, setRunningId] = useState('')

  const runJob = async id => {
    setRunningId(id)
    try {
      const result = await jobsService.run(id)
      await loadItems()
      return result
    } finally {
      setRunningId('')
    }
  }

  return {
    jobs: items,
    runningId,
    loadJobs: loadItems,
    createJob: createItem,
    updateJob: updateItem,
    deleteJob: deleteItem,
    runJob
  }
}
