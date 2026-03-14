import { useCallback, useState } from 'react'
import filesService from '../services/filesService'

export default function useFiles() {
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)

  const loadFiles = useCallback(async () => {
    setLoading(true)
    try {
      const data = await filesService.list()
      setFiles(Array.isArray(data) ? data : [])
    } catch {
      setFiles([])
    } finally {
      setLoading(false)
    }
  }, [])

  const uploadFile = useCallback(async file => {
    const result = await filesService.upload(file)
    await loadFiles()
    return result
  }, [loadFiles])

  const deleteFile = useCallback(async id => {
    await filesService.remove(id)
    await loadFiles()
  }, [loadFiles])

  return {
    files,
    loading,
    loadFiles,
    uploadFile,
    deleteFile,
    getDownloadUrl: filesService.downloadUrl
  }
}
