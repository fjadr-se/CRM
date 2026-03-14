import useCrudResource from './useCrudResource'
import timeLogsService from '../services/timeLogsService'

export default function useTimeLogs() {
  const { items, loadItems, createItem, updateItem, deleteItem } = useCrudResource(timeLogsService)

  return {
    logs: items,
    loadLogs: loadItems,
    createLog: createItem,
    updateLog: updateItem,
    deleteLog: deleteItem
  }
}
