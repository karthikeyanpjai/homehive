require('dotenv').config()
const express    = require('express')
const http       = require('http')
const cors       = require('cors')
const helmet     = require('helmet')
const morgan     = require('morgan')
const { Server } = require('socket.io')

const { connectPrisma } = require('./config/database')
const { connectRedis }  = require('./config/redis')
const { initSocket }    = require('./services/socket.service')
const { startCrons }    = require('./services/cron.service')
const logger            = require('./utils/logger')
const errorHandler      = require('./middleware/error.middleware')
const rateLimiter       = require('./middleware/rateLimit.middleware')

// Routes
const authRouter         = require('./routes/auth.routes')
const familyRouter       = require('./routes/family.routes')
const userRouter         = require('./routes/user.routes')
const taskRouter         = require('./routes/task.routes')
const choreRouter        = require('./routes/chore.routes')
const groceryRouter      = require('./routes/grocery.routes')
const budgetRouter       = require('./routes/budget.routes')
const depositRouter      = require('./routes/deposit.routes')
const investmentRouter   = require('./routes/investment.routes')
const goalRouter         = require('./routes/goal.routes')
const eventRouter        = require('./routes/event.routes')
const mealRouter         = require('./routes/meal.routes')
const chatRouter         = require('./routes/chat.routes')
const galleryRouter      = require('./routes/gallery.routes')
const healthRouter       = require('./routes/health.routes')
const documentRouter     = require('./routes/document.routes')
const contactRouter      = require('./routes/contact.routes')
const notifRouter        = require('./routes/notification.routes')

const app    = express()
const server = http.createServer(app)
const io     = new Server(server, {
  cors: {
    origin:  process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
})

// ── Middleware ────────────────────────────────────────────
app.use(helmet())
app.use(cors({
  origin:      process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json({ limit: '20mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }))
app.use(rateLimiter)
app.set('io', io)

// ── Health check ──────────────────────────────────────────
app.get('/health', (req, res) => res.json({
  status:  'ok',
  version: process.env.npm_package_version || '1.0.0',
  uptime:  Math.round(process.uptime()),
  env:     process.env.NODE_ENV,
}))

// ── API routes ────────────────────────────────────────────
const API = '/api/v1'
app.use(`${API}/auth`,          authRouter)
app.use(`${API}/family`,        familyRouter)
app.use(`${API}/users`,         userRouter)
app.use(`${API}/tasks`,         taskRouter)
app.use(`${API}/chores`,        choreRouter)
app.use(`${API}/grocery`,       groceryRouter)
app.use(`${API}/budget`,        budgetRouter)
app.use(`${API}/deposits`,      depositRouter)
app.use(`${API}/investments`,   investmentRouter)
app.use(`${API}/goals`,         goalRouter)
app.use(`${API}/events`,        eventRouter)
app.use(`${API}/meals`,         mealRouter)
app.use(`${API}/chat`,          chatRouter)
app.use(`${API}/gallery`,       galleryRouter)
app.use(`${API}/health-logs`,   healthRouter)
app.use(`${API}/documents`,     documentRouter)
app.use(`${API}/contacts`,      contactRouter)
app.use(`${API}/notifications`, notifRouter)

// ── 404 ───────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: `Route ${req.method} ${req.path} not found` }))

// ── Error handler ─────────────────────────────────────────
app.use(errorHandler)

// ── Boot ──────────────────────────────────────────────────
const PORT = process.env.PORT || 4000

async function boot() {
  try {
    await connectPrisma()
    await connectRedis()
    initSocket(io)
    startCrons()
    server.listen(PORT, () => {
      logger.info(`🐝 HomeHive API  →  http://localhost:${PORT}`)
      logger.info(`🔌 Socket.io     →  ready`)
      logger.info(`⏰ Cron jobs     →  started`)
    })
  } catch (err) {
    logger.error('Boot failed:', err)
    process.exit(1)
  }
}

boot()

module.exports = { app, server }
