import mongoose from 'mongoose'

const projectSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  client: { type: String, required: true, trim: true },
  deadline: { type: Date },
  budget: { type: Number, min: 0 },
  status: { type: String, enum: ['active', 'completed', 'on-hold'], default: 'active' },
  people: [{ type: String, trim: true }]
}, { timestamps: true })

projectSchema.index({ owner: 1, createdAt: -1 })
projectSchema.index({ owner: 1, status: 1 })

export default mongoose.model('Project', projectSchema)