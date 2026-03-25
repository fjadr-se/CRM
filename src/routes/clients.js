import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { db } from '../config/firebase.js'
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
    const snapshot = await db
      .collection('clients')
      .where('owner', '==', req.user.id)
      .get()

    const clients = snapshot.docs
      .map(doc => ({ _id: doc.id, ...doc.data() }))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))

    res.json(clients)
  } catch {
    res.status(500).json({ message: 'Unable to load clients' })
  }
})

router.post('/', createClientRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const payload = {
      ...req.body,
      owner: req.user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    const ref = await db.collection('clients').add(payload)
    const client = { _id: ref.id, ...payload }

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

    const ref = db.collection('clients').doc(req.params.id)
    const existing = await ref.get()
    if (!existing.exists) return res.status(404).json({ message: 'Client not found' })
    if (existing.data().owner !== req.user.id) return res.status(404).json({ message: 'Client not found' })

    await ref.update({
      ...updates,
      updatedAt: new Date().toISOString()
    })

    const updated = await ref.get()
    res.json({ _id: updated.id, ...updated.data() })
  } catch {
    res.status(500).json({ message: 'Unable to update client' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const ref = db.collection('clients').doc(req.params.id)
    const existing = await ref.get()
    if (!existing.exists) return res.status(404).json({ message: 'Client not found' })
    if (existing.data().owner !== req.user.id) return res.status(404).json({ message: 'Client not found' })

    await ref.delete()
    res.status(204).end()
  } catch {
    res.status(500).json({ message: 'Unable to delete client' })
  }
})

export default router
