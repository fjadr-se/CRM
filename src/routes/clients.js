import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import Client from '../model/client.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.use(protect)

const createClientRules = [
  body('name').trim().notEmpty().withMessage('Client name is required'),
  body('contactName').optional().trim().isLength({ max: 80 }).withMessage('Contact name too long'),
  body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email'),
  body('phone').optional().trim().isLength({ max: 40 }).withMessage('Phone too long'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes too long')
]

const updateClientRules = [
  body('name').optional().trim().notEmpty().withMessage('Client name cannot be empty'),
  body('contactName').optional().trim().isLength({ max: 80 }).withMessage('Contact name too long'),
  body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email'),
  body('phone').optional().trim().isLength({ max: 40 }).withMessage('Phone too long'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes too long')
]

const getValidationError = req => {
  const errors = validationResult(req)
  return errors.isEmpty() ? null : errors.array()[0].msg
}

router.get('/', async (req, res) => {
  try {
    const clients = await Client.find({ owner: req.user.id }).sort({ createdAt: -1 })
    res.json(clients)
  } catch {
    res.status(500).json({ message: 'Unable to load clients' })
  }
})

router.post('/', createClientRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const client = await Client.create({ ...req.body, owner: req.user.id })
    res.status(201).json(client)
  } catch {
    res.status(500).json({ message: 'Unable to create client' })
  }
})

router.patch('/:id', updateClientRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const allowedFields = ['name', 'contactName', 'email', 'phone', 'notes']
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    )

    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      updates,
      { new: true, runValidators: true }
    )

    if (!client) return res.status(404).json({ message: 'Client not found' })
    res.json(client)
  } catch {
    res.status(500).json({ message: 'Unable to update client' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const client = await Client.findOneAndDelete({ _id: req.params.id, owner: req.user.id })
    if (!client) return res.status(404).json({ message: 'Client not found' })
    res.status(204).end()
  } catch {
    res.status(500).json({ message: 'Unable to delete client' })
  }
})

export default router
