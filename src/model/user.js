import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  firstName: { type: String, trim: true },
  lastName: { type: String, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  profilePicture: { type: String, default: '' },
  status: { type: String, trim: true, default: '' },
  bio: { type: String, trim: true, default: '' },
  type:     { type: String, enum: ['admin', 'user', 'customer'], default: 'user' }
}, { timestamps: true })

export default mongoose.model('User', userSchema)