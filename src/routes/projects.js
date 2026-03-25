import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { db } from '../config/firebase.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.use(protect)

const createRules = [
  body('name').trim().notEmpty().withMessage('Project name is required'),
  body('client').trim().notEmpty().withMessage('Client name is required'),
  body('budget').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Budget must be a positive number'),
  body('status').optional().isIn(['active', 'on-hold', 'completed']).withMessage('Invalid status'),
  body('deadline').optional({ nullable: true }).isISO8601().withMessage('Invalid deadline date'),
  body('people').optional().isArray().withMessage('People must be an array')
]

const updateRules = [
  body('name').optional().trim().notEmpty().withMessage('Project name cannot be empty'),
  body('client').optional().trim().notEmpty().withMessage('Client cannot be empty'),
  body('budget').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Budget must be a positive number'),
  body('status').optional().isIn(['active', 'on-hold', 'completed']).withMessage('Invalid status'),
  body('deadline').optional({ nullable: true }).isISO8601().withMessage('Invalid deadline date'),
  body('people').optional().isArray().withMessage('People must be an array')
]

const getValidationError = req => {
  const errors = validationResult(req)
  return errors.isEmpty() ? null : errors.array()[0].msg
}

router.get('/', async (req, res) => {
  try {
    const snapshot = await db
      .collection('projects')
      .where('owner', '==', req.user.id)
      .get()

    const projects = snapshot.docs
      .map(doc => ({ _id: doc.id, ...doc.data() }))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))

    res.json(projects)
  } catch (err) {
    res.status(500).json({ message: 'Unable to load projects' })
  }
})

router.post('/', createRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const payload = {
      ...req.body,
      owner: req.user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    const ref = await db.collection('projects').add(payload)
    const project = {
      _id: ref.id,
      ...payload
    }

    res.status(201).json(project)
  } catch (err) {
    res.status(500).json({ message: 'Unable to create project' })
  }
})

router.patch('/:id', updateRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const allowedFields = ['name', 'client', 'deadline', 'budget', 'status', 'people']
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    )

    const ref = db.collection('projects').doc(req.params.id)
    const existing = await ref.get()
    if (!existing.exists) return res.status(404).json({ message: 'Project not found' })

    const existingData = existing.data()
    if (existingData.owner !== req.user.id) return res.status(404).json({ message: 'Project not found' })

    await ref.update({
      ...updates,
      updatedAt: new Date().toISOString()
    })

    const updated = await ref.get()
    res.json({ _id: updated.id, ...updated.data() })
  } catch (err) {
    res.status(500).json({ message: 'Unable to update project' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const ref = db.collection('projects').doc(req.params.id)
    const existing = await ref.get()
    if (!existing.exists) return res.status(404).json({ message: 'Project not found' })
    if (existing.data().owner !== req.user.id) return res.status(404).json({ message: 'Project not found' })

    await ref.delete()
    res.status(204).end()
  } catch (err) {
    res.status(500).json({ message: 'Unable to delete project' })
  }
})

export default router