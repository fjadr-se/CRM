import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import ChatMessage from '../model/chatMessage.js'
import User from '../model/user.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.use(protect)

const messageRules = [
  body('channel').optional().trim().isLength({ min: 1, max: 40 }).withMessage('Channel must be 1-40 characters'),
  body('message').trim().notEmpty().withMessage('Message is required').isLength({ max: 2000 }).withMessage('Message is too long')
]

const getValidationError = req => {
  const errors = validationResult(req)
  return errors.isEmpty() ? null : errors.array()[0].msg
}

router.get('/', async (req, res) => {
  const channel = String(req.query.channel || 'general').trim().toLowerCase() || 'general'

  try {
    const messages = await ChatMessage
      .find({ channel })
      .sort({ createdAt: -1 })
      .limit(120)
      .lean()

    const normalized = messages
      .reverse()
      .map(message => {
        const senderId = message?.senderId ? String(message.senderId) : ''
        const ownerId = message?.owner ? String(message.owner) : ''
        const isMine = senderId === String(req.user.id) || (!senderId && ownerId === String(req.user.id))

        return {
          ...message,
          isMine
        }
      })

    res.json(normalized)
  } catch {
    res.status(500).json({ message: 'Unable to load chat messages' })
  }
})

router.post('/', messageRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const io = req.app.get('io')
    const channel = String(req.body.channel || 'general').trim().toLowerCase() || 'general'
    const sender = await User.findById(req.user.id).select('firstName lastName username').lean()
    const senderName = [sender?.firstName, sender?.lastName].filter(Boolean).join(' ') || sender?.username || 'User'

    const userMessage = await ChatMessage.create({
      owner: req.user.id,
      senderId: req.user.id,
      channel,
      senderName,
      senderType: 'user',
      message: req.body.message
    })

    const lowerMessage = String(req.body.message || '').trim().toLowerCase()
    if (lowerMessage === '/summary') {
      await ChatMessage.create({
        owner: req.user.id,
        senderId: null,
        channel,
        senderName: 'Fjädr Bot',
        senderType: 'bot',
        message: 'Use Dashboard for your private KPI summary. This chat is shared across users.'
      })
    }

    if (io) {
      io.to(`chat:${channel}`).emit('chat:updated', {
        channel,
        at: Date.now()
      })
    }

    res.status(201).json(userMessage)
  } catch {
    res.status(500).json({ message: 'Unable to send message' })
  }
})

export default router
