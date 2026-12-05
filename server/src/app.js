import express from 'express'
import cors from 'cors'
import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import supplierRoutes from './routes/supplierRoutes.js'
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import rentalRoutes from './routes/rentalRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';


export function createApp() {
  const app = express()

  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true)
        }
        return callback(new Error('Not allowed by CORS'))
      },
      credentials: true,
    })
  )

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    next()
  })

  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'eventloop-api' })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/users', userRoutes)
  app.use('/api/suppliers', supplierRoutes)
  app.use('/api/categories', categoryRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/rentals', rentalRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/admin', adminRoutes);
  
  

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' })
  })

  // Centralized error handler
  app.use((err, _req, res, _next) => {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'A record with that unique value already exists.' })
    }
    if (err?.name === 'ValidationError') {
      const firstMessage = Object.values(err.errors || {})[0]?.message || err.message
      return res.status(400).json({ error: firstMessage })
    }
    if (err?.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid identifier format.' })
    }
    const status = err?.status || 500
    return res.status(status).json({
      error: status >= 500 && process.env.NODE_ENV === 'production'
        ? 'Internal server error.'
        : err?.message || 'Internal server error.',
    })
  })

  return app
}
