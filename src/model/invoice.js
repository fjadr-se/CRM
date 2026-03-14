import mongoose from 'mongoose'

const invoiceSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  invoiceNumber: { type: String, required: true, trim: true },
  client: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  dueDate: { type: Date, required: true },
  status: { type: String, enum: ['draft', 'sent', 'paid', 'overdue'], default: 'draft' },
  notes: { type: String, trim: true, default: '' }
}, { timestamps: true })

invoiceSchema.index({ owner: 1, createdAt: -1 })
invoiceSchema.index({ owner: 1, invoiceNumber: 1 }, { unique: true })

export default mongoose.model('Invoice', invoiceSchema)
