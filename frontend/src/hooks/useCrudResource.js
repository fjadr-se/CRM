import { useCallback, useEffect, useState } from 'react'

export default function useCrudResource(service, options = {}) {
  const { autoLoad = true } = options
  const [items, setItems] = useState([])

  const loadItems = useCallback(async () => {
    try {
      const data = await service.list()
      setItems(Array.isArray(data) ? data : [])
    } catch {
      setItems([])
    }
  }, [service])

  useEffect(() => {
    if (!autoLoad) return
    loadItems()
  }, [autoLoad, loadItems])

  const createItem = async payload => {
    const item = await service.create(payload)
    await loadItems()
    return item
  }

  const updateItem = async (id, payload) => {
    const item = await service.update(id, payload)
    await loadItems()
    return item
  }

  const deleteItem = async id => {
    await service.remove(id)
    await loadItems()
  }

  return {
    items,
    loadItems,
    createItem,
    updateItem,
    deleteItem
  }
}
