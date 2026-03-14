import mongoose from 'mongoose'

const fileAssetSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  originalName: { type: String, required: true, trim: true },
  fileName: { type: String, required: true, trim: true },
  mimeType: { type: String, trim: true, default: 'application/octet-stream' },
  size: { type: Number, required: true, min: 0 },
  storagePath: { type: String, required: true, trim: true }
}, { timestamps: true })

fileAssetSchema.index({ owner: 1, createdAt: -1 })

export default mongoose.model('FileAsset', fileAssetSchema)
