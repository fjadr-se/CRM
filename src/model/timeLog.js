import mongoose from 'mongoose'

const timeLogSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  project: { type: String, required: true, trim: true },
  client: { type: String, trim: true, default: '' },
  date: { type: Date, required: true },
  hours: { type: Number, required: true, min: 0.25, max: 24 },
  note: { type: String, trim: true, default: '' },
  billable: { type: Boolean, default: true }
}, { timestamps: true })

timeLogSchema.index({ owner: 1, date: -1 })

export default mongoose.model('TimeLog', timeLogSchema)
