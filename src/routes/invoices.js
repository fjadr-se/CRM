import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { db } from '../config/firebase.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.use(protect)

const createInvoiceRules = [
  body('invoiceNumber').trim().notEmpty().withMessage('Invoice number is required'),
  body('client').trim().notEmpty().withMessage('Client is required'),
  body('amount').isFloat({ min: 0 }).withMessage('Amount must be positive'),
  body('dueDate').isISO8601().withMessage('Invalid due date'),
  body('status').optional().isIn(['draft', 'sent', 'paid', 'overdue']).withMessage('Invalid status'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes too long')
]

const updateInvoiceRules = [
  body('invoiceNumber').optional().trim().notEmpty().withMessage('Invoice number cannot be empty'),
  body('client').optional().trim().notEmpty().withMessage('Client cannot be empty'),
  body('amount').optional().isFloat({ min: 0 }).withMessage('Amount must be positive'),
  body('dueDate').optional().isISO8601().withMessage('Invalid due date'),
  body('status').optional().isIn(['draft', 'sent', 'paid', 'overdue']).withMessage('Invalid status'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes too long')
]

const getValidationError = req => {
  const errors = validationResult(req)
  return errors.isEmpty() ? null : errors.array()[0].msg
}

router.get('/', async (req, res) => {
  try {
    const snapshot = await db
      .collection('invoices')
      .where('owner', '==', req.user.id)
      .get()

    const invoices = snapshot.docs
      .map(doc => ({ _id: doc.id, ...doc.data() }))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))

    res.json(invoices)
  } catch {
    res.status(500).json({ message: 'Unable to load invoices' })
  }
})

router.post('/', createInvoiceRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const duplicate = await db
      .collection('invoices')
      .where('owner', '==', req.user.id)
      .where('invoiceNumber', '==', req.body.invoiceNumber)
      .limit(1)
      .get()

    if (!duplicate.empty) {
      return res.status(409).json({ message: 'Invoice number already exists' })
    }

    const payload = {
      ...req.body,
      owner: req.user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    const ref = await db.collection('invoices').add(payload)
    const invoice = { _id: ref.id, ...payload }

    res.status(201).json(invoice)
  } catch (error) {
    res.status(500).json({ message: 'Unable to create invoice' })
  }
})

router.patch('/:id', updateInvoiceRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const allowedFields = ['invoiceNumber', 'client', 'amount', 'dueDate', 'status', 'notes']
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    )

    const ref = db.collection('invoices').doc(req.params.id)
    const existing = await ref.get()
    if (!existing.exists) return res.status(404).json({ message: 'Invoice not found' })

    const existingData = existing.data()
    if (existingData.owner !== req.user.id) return res.status(404).json({ message: 'Invoice not found' })

    if (updates.invoiceNumber && updates.invoiceNumber !== existingData.invoiceNumber) {
      const duplicate = await db
        .collection('invoices')
        .where('owner', '==', req.user.id)
        .where('invoiceNumber', '==', updates.invoiceNumber)
        .limit(1)
        .get()

      if (!duplicate.empty) {
        return res.status(409).json({ message: 'Invoice number already exists' })
      }
    }

    await ref.update({
      ...updates,
      updatedAt: new Date().toISOString()
    })

    const updated = await ref.get()
    res.json({ _id: updated.id, ...updated.data() })
  } catch (error) {
    res.status(500).json({ message: 'Unable to update invoice' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const ref = db.collection('invoices').doc(req.params.id)
    const existing = await ref.get()
    if (!existing.exists) return res.status(404).json({ message: 'Invoice not found' })
    if (existing.data().owner !== req.user.id) return res.status(404).json({ message: 'Invoice not found' })

    await ref.delete()
    res.status(204).end()
  } catch {
    res.status(500).json({ message: 'Unable to delete invoice' })
  }
})

export default router
