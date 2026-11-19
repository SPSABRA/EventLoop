import axios from 'axios'

/**
 * Shared Axios client foundation for EventLoop API integration.
 * Team members responsible for Catalog, Rentals, Suppliers, Auth, and Checkout
 * can import this pre-configured instance when connecting to the Node.js/Express backend.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export default apiClient
