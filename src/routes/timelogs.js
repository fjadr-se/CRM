import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import TimeLog from '../model/timeLog.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.use(protect)

const createLogRules = [
  body('project').trim().notEmpty().withMessage('Project is required'),
  body('client').optional().trim().isLength({ max: 120 }).withMessage('Client is too long'),
  body('date').isISO8601().withMessage('Invalid date'),
  body('hours').isFloat({ min: 0.25, max: 24 }).withMessage('Hours must be between 0.25 and 24'),
  body('note').optional().trim().isLength({ max: 400 }).withMessage('Note is too long'),
  body('billable').optional().isBoolean().withMessage('Billable must be true or false')
]

const updateLogRules = [
  body('project').optional().trim().notEmpty().withMessage('Project cannot be empty'),
  body('client').optional().trim().isLength({ max: 120 }).withMessage('Client is too long'),
  body('date').optional().isISO8601().withMessage('Invalid date'),
  body('hours').optional().isFloat({ min: 0.25, max: 24 }).withMessage('Hours must be between 0.25 and 24'),
  body('note').optional().trim().isLength({ max: 400 }).withMessage('Note is too long'),
  body('billable').optional().isBoolean().withMessage('Billable must be true or false')
]

const getValidationError = req => {
  const errors = validationResult(req)
  return errors.isEmpty() ? null : errors.array()[0].msg
}

router.get('/', async (req, res) => {
  try {
    const logs = await TimeLog.find({ owner: req.user.id }).sort({ date: -1, createdAt: -1 })
    res.json(logs)
  } catch {
    res.status(500).json({ message: 'Unable to load time logs' })
  }
})

router.post('/', createLogRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const log = await TimeLog.create({ ...req.body, owner: req.user.id })
    res.status(201).json(log)
  } catch {
    res.status(500).json({ message: 'Unable to create time log' })
  }
})

router.patch('/:id', updateLogRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const allowedFields = ['project', 'client', 'date', 'hours', 'note', 'billable']
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    )

    const log = await TimeLog.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      updates,
      { new: true, runValidators: true }
    )

    if (!log) return res.status(404).json({ message: 'Time log not found' })
    res.json(log)
  } catch {
    res.status(500).json({ message: 'Unable to update time log' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const log = await TimeLog.findOneAndDelete({ _id: req.params.id, owner: req.user.id })
    if (!log) return res.status(404).json({ message: 'Time log not found' })
    res.status(204).end()
  } catch {
    res.status(500).json({ message: 'Unable to delete time log' })
  }
})

export default router
