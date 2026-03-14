import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import Invoice from '../model/invoice.js'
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
    const invoices = await Invoice.find({ owner: req.user.id }).sort({ createdAt: -1 })
    res.json(invoices)
  } catch {
    res.status(500).json({ message: 'Unable to load invoices' })
  }
})

router.post('/', createInvoiceRules, async (req, res) => {
  const validationError = getValidationError(req)
  if (validationError) return res.status(400).json({ message: validationError })

  try {
    const invoice = await Invoice.create({ ...req.body, owner: req.user.id })
    res.status(201).json(invoice)
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: 'Invoice number already exists' })
    }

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

    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      updates,
      { new: true, runValidators: true }
    )

    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    res.json(invoice)
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: 'Invoice number already exists' })
    }

    res.status(500).json({ message: 'Unable to update invoice' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const invoice = await Invoice.findOneAndDelete({ _id: req.params.id, owner: req.user.id })
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    res.status(204).end()
  } catch {
    res.status(500).json({ message: 'Unable to delete invoice' })
  }
})

export default router
