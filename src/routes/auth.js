import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { body, validationResult } from 'express-validator'
import rateLimit from 'express-rate-limit'
import User from '../model/user.js'
import { protect } from '../middleware/auth.js'

const router = Router()

const sendValidationError = (req, res) => {
  const errors = validationResult(req)
  if (errors.isEmpty()) return false
  res.status(400).json({ message: errors.array()[0].msg })
  return true
}

// Rate limiters
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { message: 'Too many login attempts, try again in 15 minutes' }
})

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: { message: 'Too many accounts created, try again later' }
})

// Validation rules
const registerRules = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters')
    .matches(/^[a-zA-Z0-9_.-]+$/).withMessage('Username contains invalid characters'),
  body('firstName').trim().isLength({ max: 50 }).withMessage('First name too long'),
  body('lastName').trim().isLength({ max: 50 }).withMessage('Last name too long'),
  body('email').isEmail().normalizeEmail().withMessage('Invalid email'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
]

const loginRules = [
  body('email').isEmail().normalizeEmail().withMessage('Invalid email'),
  body('password').notEmpty().withMessage('Password is required')
]

const updateProfileRules = [
  body('firstName').optional().trim().isLength({ max: 50 }).withMessage('First name too long'),
  body('lastName').optional().trim().isLength({ max: 50 }).withMessage('Last name too long'),
  body('status').optional().trim().isLength({ max: 120 }).withMessage('Status is too long'),
  body('bio').optional().trim().isLength({ max: 400 }).withMessage('Bio is too long'),
  body('profilePicture').optional({ nullable: true }).isLength({ max: 200000 }).withMessage('Profile picture payload too large')
]

const cookieOptions = {
  httpOnly: true,             // JS cannot access the cookie
  secure: process.env.NODE_ENV === 'production', // HTTPS only in production
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
}

router.post('/register', registerLimiter, registerRules, async (req, res) => {
  if (sendValidationError(req, res)) return

  try {
    const { username, firstName, lastName, email, password } = req.body

    const existing = await User.findOne({ $or: [{ email }, { username }] })
    if (existing) return res.status(409).json({ message: 'Email or username already in use' })

    const hashed = await bcrypt.hash(password, 12)
    const user = await User.create({ username, firstName, lastName, email, password: hashed })

    res.status(201).json({ message: 'Account created', userId: user._id })
  } catch (err) {
    res.status(500).json({ message: 'Unable to create account' })
  }
})

router.post('/login', loginLimiter, loginRules, async (req, res) => {
  if (sendValidationError(req, res)) return

  try {
    const { email, password } = req.body

    const user = await User.findOne({ email })
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    const token = jwt.sign(
      { id: user._id, type: user.type },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    )

    // Send token as httpOnly cookie instead of in response body
    res.cookie('token', token, cookieOptions)
    res.json({ user: { id: user._id, username: user.username, firstName: user.firstName, email: user.email, type: user.type } })
  } catch (err) {
    res.status(500).json({ message: 'Unable to sign in right now' })
  }
})

router.post('/logout', (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  })
  res.json({ message: 'Logged out' })
})

router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password').lean()
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json(user)
  } catch (err) {
    res.status(500).json({ message: 'Unable to fetch profile' })
  }
})

router.patch('/me', protect, updateProfileRules, async (req, res) => {
  if (sendValidationError(req, res)) return

  try {
    const allowedFields = ['firstName', 'lastName', 'status', 'bio', 'profilePicture']
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    )

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true, runValidators: true, select: '-password' }
    ).lean()

    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json(user)
  } catch {
    res.status(500).json({ message: 'Unable to update profile' })
  }
})

export default router