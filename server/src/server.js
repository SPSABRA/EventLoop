import dotenv from 'dotenv'
import { connectDB, disconnectDB } from './config/db.js'
import { createApp } from './app.js'

dotenv.config()

const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  await connectDB()
  const app = createApp()
  const server = app.listen(PORT, () => {
    console.log(`[server] EventLoop API listening on http://localhost:${PORT}`)
  })

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDB()
      process.exit(0)
    })
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

startServer().catch((err) => {
  console.error('[server] failed to start:', err.message)
  process.exit(1)
})
