import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import Project from '../model/project.js'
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
    const projects = await Project.find({ owner: req.user.id }).sort({ createdAt: -1 })
    res.json(projects)
  } catch (err) {
    res.status(500).json({ message: 'Unable to load projects' })
  }
})

router.post('/', createRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const project = await Project.create({
      ...req.body,
      owner: req.user.id
    })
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

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      updates,
      { new: true, runValidators: true }
    )

    if (!project) return res.status(404).json({ message: 'Project not found' })
    res.json(project)
  } catch (err) {
    res.status(500).json({ message: 'Unable to update project' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user.id })
    if (!project) return res.status(404).json({ message: 'Project not found' })
    res.status(204).end()
  } catch (err) {
    res.status(500).json({ message: 'Unable to delete project' })
  }
})

export default router