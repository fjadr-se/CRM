import mongoose from 'mongoose'

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  client: { type: String, required: true, trim: true },
  deadline: { type: Date },
  budget: { type: Number },
  status: { type: String, enum: ['active', 'completed', 'on-hold'], default: 'active' },
  people: [{ type: String, trim: true }]
}, { timestamps: true })

export default mongoose.model('Project', projectSchema)