import jwt from 'jsonwebtoken'

export const protect = (req, res, next) => {
  const token = req.cookies?.token
  const expectsHtml = req.accepts('html') && !req.path.startsWith('/api/')

  const reject = message => {
    if (expectsHtml) return res.redirect('/')
    return res.status(401).json({ message })
  }

  if (!token) return reject('Not authenticated')

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    reject('Invalid or expired token')
  }
}