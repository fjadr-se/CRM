import useCrudResource from './useCrudResource'
import clientsService from '../services/clientsService'

export default function useClients() {
  const { items, loadItems, createItem, updateItem, deleteItem } = useCrudResource(clientsService)

  return {
    clients: items,
    loadClients: loadItems,
    createClient: createItem,
    updateClient: updateItem,
    deleteClient: deleteItem
  }
}
