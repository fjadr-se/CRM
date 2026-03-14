import useCrudResource from './useCrudResource'
import projectsService from '../services/projectsService'

export default function useProjects() {
  const { items, loadItems, createItem, updateItem, deleteItem } = useCrudResource(projectsService)

  return {
    projects: items,
    loadProjects: loadItems,
    createProject: createItem,
    updateProject: updateItem,
    deleteProject: deleteItem
  }
}
