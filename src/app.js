import 'dotenv/config'
import express from 'express'
import { createServer } from 'http'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import jwt from 'jsonwebtoken'
import { Server } from 'socket.io'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { existsSync } from 'fs'
import authRoutes from './routes/auth.js'
import projectRoutes from './routes/projects.js'
import clientsRoutes from './routes/clients.js'
import timeLogsRoutes from './routes/timelogs.js'
import invoicesRoutes from './routes/invoices.js'
import jobsRoutes from './routes/jobs.js'
import chatRoutes from './routes/chat.js'
import filesRoutes from './routes/files.js'
import { protect } from './middleware/auth.js'
import { db } from './config/firebase.js'

const app = express()
const __dirname = dirname(fileURLToPath(import.meta.url))
const frontendDistDir = join(__dirname, '../frontend-dist')
const hasFrontendBuild = existsSync(frontendDistDir)
const corsOrigin = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map(value => value.trim()) : true
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    credentials: true
  }
})

const toChannelName = value => String(value || 'general').trim().toLowerCase() || 'general'
const toRoom = channel => `chat:${channel}`
const roomMembers = new Map()
const roomTypers = new Map()

const upsertRoomMember = (room, socketId, member) => {
  if (!roomMembers.has(room)) roomMembers.set(room, new Map())
  roomMembers.get(room).set(socketId, member)
}

const removeRoomMember = (room, socketId) => {
  const members = roomMembers.get(room)
  if (!members) return
  members.delete(socketId)
  if (members.size === 0) roomMembers.delete(room)
}

const getRoomPresence = room => {
  const members = roomMembers.get(room)
  if (!members) return []

  const deduped = new Map()
  for (const member of members.values()) {
    if (!member?.userId) continue
    deduped.set(member.userId, member)
  }

  return Array.from(deduped.values()).map(member => ({
    userId: member.userId,
    name: member.name
  }))
}

const emitPresence = room => {
  io.to(room).emit('chat:presence', {
    room,
    users: getRoomPresence(room)
  })
}

const setTypingState = (room, userId, name, isTyping) => {
  if (!roomTypers.has(room)) roomTypers.set(room, new Map())
  const typers = roomTypers.get(room)

  if (isTyping) {
    typers.set(userId, { userId, name })
  } else {
    typers.delete(userId)
  }

  if (typers.size === 0) {
    roomTypers.delete(room)
  }
}

const clearTypingUser = (room, userId) => {
  const typers = roomTypers.get(room)
  if (!typers) return
  typers.delete(userId)
  if (typers.size === 0) roomTypers.delete(room)
}

const getRoomTypers = room => {
  const typers = roomTypers.get(room)
  if (!typers) return []
  return Array.from(typers.values())
}

const emitTyping = room => {
  io.to(room).emit('chat:typing', {
    room,
    users: getRoomTypers(room)
  })
}

const tokenFromCookieHeader = cookieHeader => {
  const tokenPair = String(cookieHeader || '')
    .split(';')
    .map(part => part.trim())
    .find(part => part.startsWith('token='))

  if (!tokenPair) return ''
  return decodeURIComponent(tokenPair.slice('token='.length))
}

io.use((socket, next) => {
  try {
    const token = tokenFromCookieHeader(socket.handshake.headers.cookie)
    if (!token) return next(new Error('Not authenticated'))

    socket.data.user = jwt.verify(token, process.env.JWT_SECRET)
    return next()
  } catch {
    return next(new Error('Invalid or expired token'))
  }
})

io.on('connection', async socket => {
  const socketUserId = String(socket.data.user?.id || '')

  let userRecord = null
  if (socket.data.user?.firebaseId) {
    const doc = await db.collection('users').doc(socket.data.user.firebaseId).get().catch(() => null)
    userRecord = doc?.exists ? doc.data() : null
  }

  if (!userRecord && socketUserId) {
    const snapshot = await db
      .collection('users')
      .where('ownerId', '==', socketUserId)
      .limit(1)
      .get()
      .catch(() => null)

    userRecord = snapshot?.docs?.[0]?.data() || null
  }

  const socketUserName = [userRecord?.firstName, userRecord?.lastName].filter(Boolean).join(' ') || userRecord?.username || 'User'

  let currentChannel = toChannelName('general')
  let currentRoom = toRoom(currentChannel)

  socket.join(currentRoom)
  upsertRoomMember(currentRoom, socket.id, {
    userId: socketUserId,
    name: socketUserName
  })
  emitPresence(currentRoom)

  socket.on('chat:join', payload => {
    const nextChannel = toChannelName(payload?.channel)
    if (nextChannel === currentChannel) return

    clearTypingUser(currentRoom, socketUserId)
    emitTyping(currentRoom)
    removeRoomMember(currentRoom, socket.id)
    emitPresence(currentRoom)
    socket.leave(currentRoom)

    currentChannel = nextChannel
    currentRoom = toRoom(currentChannel)

    socket.join(currentRoom)
    upsertRoomMember(currentRoom, socket.id, {
      userId: socketUserId,
      name: socketUserName
    })
    emitPresence(currentRoom)
    emitTyping(currentRoom)
  })

  socket.on('chat:typing', payload => {
    const channel = toChannelName(payload?.channel || currentChannel)
    const room = toRoom(channel)
    const isTyping = Boolean(payload?.isTyping)

    setTypingState(room, socketUserId, socketUserName, isTyping)
    emitTyping(room)
  })

  socket.on('disconnect', () => {
    clearTypingUser(currentRoom, socketUserId)
    emitTyping(currentRoom)
    removeRoomMember(currentRoom, socket.id)
    emitPresence(currentRoom)
  })
})

app.set('io', io)

app.set('trust proxy', 1)

app.use(helmet())
app.use(cors({
  origin: corsOrigin,
  credentials: true
}))
app.use(express.json({ limit: '100kb' }))
app.use(cookieParser())
if (hasFrontendBuild) {
  app.use(express.static(frontendDistDir))
}

app.use('/api/auth', authRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/clients', clientsRoutes)
app.use('/api/timelogs', timeLogsRoutes)
app.use('/api/invoices', invoicesRoutes)
app.use('/api/jobs', jobsRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/files', filesRoutes)

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

if (hasFrontendBuild) {
  const protectedPaths = ['/dashboard', '/projects', '/clients', '/timelog', '/invoices', '/jobs', '/chat', '/files', '/profile']
  const sendSpa = (_req, res) => res.sendFile(join(frontendDistDir, 'index.html'))

  app.get('/', sendSpa)

  for (const path of protectedPaths) {
    app.get(path, protect, sendSpa)
  }
} else {
  const message = {
    message: 'Frontend build not found. Run "npm run build:web" for production or "npm run dev" for development.'
  }

  app.get('/', (_req, res) => {
    res.status(503).json(message)
  })

  app.get(['/dashboard', '/projects', '/clients', '/timelog', '/invoices', '/jobs', '/chat', '/files', '/profile'], (_req, res) => {
    res.status(503).json(message)
  })
}

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'API route not found' })
})

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ message: 'Internal server error' })
})

async function start() {
  try {
    const snapshot = await db
      .collection('users')
      .where('username', '==', 'oscar')
      .limit(1)
      .get()

    const oscar = snapshot.docs[0]
    
    const projects = await db.collection('projects').get()

    for (const doc of projects.docs) {
      const data = doc.data()

      if (!data.owner && oscar?.id) {
        await doc.ref.update({
          owner: oscar.id
        })
      }
    }

    httpServer.listen(process.env.PORT, () => {
      console.log(`Running on http://localhost:${process.env.PORT}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

await start()