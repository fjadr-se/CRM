import mongoose from 'mongoose'

const jobSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ['email', 'webhook', 'cicd', 'digest'], required: true },
  schedule: { type: String, trim: true, default: 'manual' },
  targetUrl: { type: String, trim: true, default: '' },
  isActive: { type: Boolean, default: true },
  payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  lastRunAt: { type: Date, default: null },
  lastStatus: { type: String, enum: ['idle', 'success', 'failed'], default: 'idle' },
  lastMessage: { type: String, trim: true, default: '' }
}, { timestamps: true })

jobSchema.index({ owner: 1, createdAt: -1 })
jobSchema.index({ owner: 1, type: 1 })

export default mongoose.model('Job', jobSchema)
