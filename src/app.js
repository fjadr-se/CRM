import 'dotenv/config'
import express from 'express'
import mongoose from 'mongoose'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import authRoutes from './routes/auth.js'
import projectRoutes from './routes/projects.js'

const app = express()
const __dirname = dirname(fileURLToPath(import.meta.url))

// Security headers
//app.use(helmet())


app.use(express.json())
app.use(cookieParser())
app.use(express.static(join(__dirname, '../public')))

app.use('/api/auth', authRoutes)
app.use('/api/projects', projectRoutes)

app.get('/dashboard', (req, res) => {
  res.sendFile(join(__dirname, '../public/dashboard.html'))
})
app.get('/projects', (req, res) => {
  res.sendFile(join(__dirname, '../public/projects.html'))
})

await mongoose.connect(process.env.MONGO_URI)
console.log('MongoDB connected')

app.listen(process.env.PORT, () => {
  console.log(`Running on http://localhost:${process.env.PORT}`)
})