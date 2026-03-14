import { Router } from 'express'
import { mkdirSync, unlink } from 'fs'
import { join, extname } from 'path'
import multer from 'multer'
import FileAsset from '../model/fileAsset.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.use(protect)

const uploadDir = join(process.cwd(), 'uploads')
mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDir),
  filename: (req, file, callback) => {
    const safeExt = extname(file.originalname || '').slice(0, 12)
    const uniqueName = `${req.user.id}-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`
    callback(null, uniqueName)
  }
})

const upload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024
  }
})

router.get('/', async (req, res) => {
  try {
    const files = await FileAsset.find({ owner: req.user.id }).sort({ createdAt: -1 })
    res.json(files)
  } catch {
    res.status(500).json({ message: 'Unable to load files' })
  }
})

router.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'File is required' })

  try {
    const asset = await FileAsset.create({
      owner: req.user.id,
      originalName: req.file.originalname,
      fileName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      storagePath: req.file.path
    })

    res.status(201).json(asset)
  } catch {
    res.status(500).json({ message: 'Unable to upload file' })
  }
})

router.get('/:id/download', async (req, res) => {
  try {
    const asset = await FileAsset.findOne({ _id: req.params.id, owner: req.user.id })
    if (!asset) return res.status(404).json({ message: 'File not found' })

    res.download(asset.storagePath, asset.originalName)
  } catch {
    res.status(500).json({ message: 'Unable to download file' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const asset = await FileAsset.findOneAndDelete({ _id: req.params.id, owner: req.user.id })
    if (!asset) return res.status(404).json({ message: 'File not found' })

    unlink(asset.storagePath, () => {
      res.status(204).end()
    })
  } catch {
    res.status(500).json({ message: 'Unable to delete file' })
  }
})

export default router
