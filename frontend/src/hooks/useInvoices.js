import useCrudResource from './useCrudResource'
import invoicesService from '../services/invoicesService'

export default function useInvoices() {
  const { items, loadItems, createItem, updateItem, deleteItem } = useCrudResource(invoicesService)

  return {
    invoices: items,
    loadInvoices: loadItems,
    createInvoice: createItem,
    updateInvoice: updateItem,
    deleteInvoice: deleteItem
  }
}
