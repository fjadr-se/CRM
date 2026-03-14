import { useEffect, useMemo, useState } from 'react'
import useFiles from '../hooks/useFiles'
import { formatDateTime } from '../lib/helpers'

const formatBytes = value => {
  const size = Number(value || 0)
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export default function FilesPage() {
  const { files, loading, loadFiles, uploadFile, deleteFile, getDownloadUrl } = useFiles()
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    loadFiles()
  }, [loadFiles])

  const totalSize = useMemo(
    () => files.reduce((sum, file) => sum + Number(file.size || 0), 0),
    [files]
  )

  const onSelectFile = async event => {
    const file = event.target.files?.[0]
    if (!file) return

    setError('')
    setUploading(true)
    try {
      await uploadFile(file)
      event.target.value = ''
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  const remove = async id => {
    if (!window.confirm('Delete this file?')) return
    setError('')
    try {
      await deleteFile(id)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="card">
      <div className="card-headline">
        <div>
          <div className="card-title">File storage</div>
          <div className="muted">Keep CRM assets in one secure workspace bucket.</div>
        </div>
        <div className="mini-stats compact files-stats">
          <div className="mini-stat"><div className="mini-stat-label">Files</div><div className="mini-stat-value">{files.length}</div></div>
          <div className="mini-stat"><div className="mini-stat-label">Storage</div><div className="mini-stat-value">{formatBytes(totalSize)}</div></div>
        </div>
      </div>

      <div className="file-upload-row">
        <input type="file" onChange={onSelectFile} disabled={uploading} />
        <button type="button" className="btn-ghost" onClick={loadFiles}>{loading ? 'Loading...' : 'Refresh'}</button>
      </div>

      {error ? <div className="msg error">{error}</div> : null}

      {!files.length ? <div className="empty">No files uploaded yet.</div> : (
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Size</th>
              <th>Uploaded</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {files.map(file => (
              <tr key={file._id}>
                <td>{file.originalName}</td>
                <td>{file.mimeType || '-'}</td>
                <td>{formatBytes(file.size)}</td>
                <td>{formatDateTime(file.createdAt)}</td>
                <td>
                  <div className="actions left wrap">
                    <a className="btn-ghost" href={getDownloadUrl(file._id)}>Download</a>
                    <button type="button" className="btn-danger" onClick={() => remove(file._id)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
