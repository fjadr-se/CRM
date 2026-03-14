import mongoose from 'mongoose'

const chatMessageSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  channel: { type: String, trim: true, default: 'general' },
  senderName: { type: String, trim: true, default: 'You' },
  senderType: { type: String, enum: ['user', 'bot', 'system'], default: 'user' },
  message: { type: String, required: true, trim: true, maxlength: 2000 }
}, { timestamps: true })

chatMessageSchema.index({ channel: 1, createdAt: -1 })

export default mongoose.model('ChatMessage', chatMessageSchema)
