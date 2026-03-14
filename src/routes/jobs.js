import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import Job from '../model/job.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.use(protect)

const createRules = [
  body('name').trim().notEmpty().withMessage('Job name is required'),
  body('type').isIn(['email', 'webhook', 'cicd', 'digest']).withMessage('Invalid job type'),
  body('schedule').optional().trim().isLength({ max: 120 }).withMessage('Schedule is too long'),
  body('targetUrl').optional({ values: 'falsy' }).isURL().withMessage('Target URL must be valid'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false')
]

const updateRules = [
  body('name').optional().trim().notEmpty().withMessage('Job name cannot be empty'),
  body('type').optional().isIn(['email', 'webhook', 'cicd', 'digest']).withMessage('Invalid job type'),
  body('schedule').optional().trim().isLength({ max: 120 }).withMessage('Schedule is too long'),
  body('targetUrl').optional({ values: 'falsy' }).isURL().withMessage('Target URL must be valid'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false')
]

const getValidationError = req => {
  const errors = validationResult(req)
  return errors.isEmpty() ? null : errors.array()[0].msg
}

router.get('/', async (req, res) => {
  try {
    const jobs = await Job.find({ owner: req.user.id }).sort({ createdAt: -1 })
    res.json(jobs)
  } catch {
    res.status(500).json({ message: 'Unable to load jobs' })
  }
})

router.post('/', createRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const job = await Job.create({ ...req.body, owner: req.user.id })
    res.status(201).json(job)
  } catch {
    res.status(500).json({ message: 'Unable to create job' })
  }
})

router.patch('/:id', updateRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const allowedFields = ['name', 'type', 'schedule', 'targetUrl', 'isActive', 'payload']
    const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowedFields.includes(key)))

    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      updates,
      { new: true, runValidators: true }
    )

    if (!job) return res.status(404).json({ message: 'Job not found' })
    res.json(job)
  } catch {
    res.status(500).json({ message: 'Unable to update job' })
  }
})

router.post('/:id/run', async (req, res) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, owner: req.user.id })
    if (!job) return res.status(404).json({ message: 'Job not found' })

    job.lastRunAt = new Date()
    job.lastStatus = 'success'
    job.lastMessage = job.type === 'email'
      ? 'Queued email automation run'
      : job.type === 'cicd'
        ? 'Triggered CI/CD automation run'
        : 'Executed automation run'

    await job.save()
    res.json(job)
  } catch {
    res.status(500).json({ message: 'Unable to run job' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const job = await Job.findOneAndDelete({ _id: req.params.id, owner: req.user.id })
    if (!job) return res.status(404).json({ message: 'Job not found' })
    res.status(204).end()
  } catch {
    res.status(500).json({ message: 'Unable to delete job' })
  }
})

export default router
