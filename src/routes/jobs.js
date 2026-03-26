import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { protect } from '../middleware/auth.js'
import { db } from '../config/firebase.js'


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
    const snapshot = await db
      .collection('jobs')
      .where('owner', '==', req.user.id)
      .get()

    const jobs = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    res.json(jobs)

  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Unable to load jobs' })
  }
})

router.post('/', createRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const docRef = await db.collection('jobs').add({
      ...req.body,
      owner: req.user.id,
      createdAt: new Date(),
      lastRunAt: null,
      lastStatus: null,
      lastMessage: null
    })

    res.status(201).json({
      id: docRef.id,
      ...req.body,
      owner: req.user.id
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: error.message })
  }
})

router.patch('/:id', updateRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const allowedFields = ['name', 'type', 'schedule', 'targetUrl', 'isActive', 'payload']
    const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowedFields.includes(key)))

    const docRef = db.collection('jobs').doc(req.params.id)
    const doc = await docRef.get()

    if (!doc.exists || String(doc.data().owner) !== String(req.user.id)) {
      return res.status(404).json({ message: 'Job not found' })
    }

    await docRef.update(updates)
    const updatedJob = (await docRef.get()).data()
    res.json({ id: docRef.id, ...updatedJob })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Unable to update job' })
  }
})

router.post('/:id/run', async (req, res) => {
  try {
    const docRef = db.collection('jobs').doc(req.params.id)
    const doc = await docRef.get()

    if (!doc.exists || String(doc.data().owner) !== String(req.user.id)) {
      return res.status(404).json({ message: 'Job not found' })
    }

    const jobData = doc.data()
    const lastMessage =
      jobData.type === 'email'
        ? 'Queued email automation run'
        : jobData.type === 'cicd'
        ? 'Triggered CI/CD automation run'
        : 'Executed automation run'

    await docRef.update({
      lastRunAt: new Date(),
      lastStatus: 'success',
      lastMessage
    })

    const updatedJob = (await docRef.get()).data()
    res.json({ id: docRef.id, ...updatedJob })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Unable to run job' })
  }
})

router.delete('/:id', async (req, res) => { 
  try {
    const snapshot = await db
      .collection('jobs')
      .where('owner', '==', req.user.id)
      .where('__name__', '==', req.params.id)
      .get();

    if (snapshot.empty) {
      return res.status(404).json({ message: 'Job not found' });
    }

    await snapshot.docs[0].ref.delete();
    res.status(204).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to delete job' });
  }
});

export default router
