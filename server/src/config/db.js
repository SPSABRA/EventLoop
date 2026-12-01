import mongoose from 'mongoose'
import dotenv from 'dotenv'

dotenv.config()

/**
 * Connects to MongoDB. M07 (Backend API) calls this once from server.js:
 *
 *   import { connectDB } from './config/db.js'
 *   await connectDB()
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI is missing. Copy .env.example to .env first.')
  }
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri)
  console.log(`[db] connected: ${mongoose.connection.host}/${mongoose.connection.name}`)
  return mongoose.connection
}

export async function disconnectDB() {
  await mongoose.disconnect()
}
