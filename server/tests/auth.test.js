import test, { after, beforeEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import mongoose from 'mongoose'
import { createApp } from '../src/app.js'
import {
  Product,
  ROLES,
  SUPPLIER_STATUS,
  SupplierProfile,
  USER_STATUS,
  User,
} from '../src/models/index.js'
import {
  hashPassword,
  signAccessToken,
  validatePasswordStrength,
  verifyAccessToken,
  verifyPassword,
} from '../src/utils/auth.js'

const oid = () => new mongoose.Types.ObjectId()

// In-memory store backing Mongoose static methods for HTTP tests without MongoDB daemon
function createMemoryStore() {
  const users = []
  const profiles = []

  const wrapDoc = (doc, collection, isUser = false) => {
    const instance = {
      ...doc,
      async save() {
        const idx = collection.findIndex((d) => String(d._id) === String(instance._id))
        if (idx >= 0) {
          collection[idx] = { ...collection[idx], ...instance }
          delete collection[idx].save
          delete collection[idx].toJSON
        }
        return instance
      },
      toJSON() {
        const copy = { ...instance }
        delete copy.save
        delete copy.toJSON
        if (isUser) {
          delete copy.password
          delete copy.tokenVersion
          copy.memberSince = copy.createdAt
        } else {
          copy.joinedDate = copy.createdAt
        }
        return copy
      },
    }
    return instance
  }

  const makeQuery = (resolver) => {
    const q = {
      select() { return q },
      sort() { return q },
      then(resolve, reject) {
        return Promise.resolve().then(resolver).then(resolve, reject)
      },
    }
    return q
  }

  return { users, profiles, wrapDoc, makeQuery }
}

test('password validation and bcrypt hashing', async () => {
  assert.equal(validatePasswordStrength('short1').valid, false)
  assert.equal(validatePasswordStrength('onlyletters').valid, false)
  assert.equal(validatePasswordStrength('12345678').valid, false)
  assert.equal(validatePasswordStrength('Password123').valid, true)

  const hash = await hashPassword('Password@123')
  assert.match(hash, /^\$2[aby]\$/)
  assert.notEqual(hash, 'Password@123')
  assert.equal(await verifyPassword('Password@123', hash), true)
  assert.equal(await verifyPassword('WrongPass1', hash), false)
})

test('JWT signing and verification carries sub, role, and tokenVersion', () => {
  const fakeUserId = oid()
  const token = signAccessToken({ _id: fakeUserId, role: ROLES.SUPPLIER, tokenVersion: 2 })
  const payload = verifyAccessToken(token)
  assert.equal(payload.sub, String(fakeUserId))
  assert.equal(payload.role, ROLES.SUPPLIER)
  assert.equal(payload.tokenVersion, 2)
})

test('HTTP auth, supplier onboarding, profile management, and RBAC suite', async (t) => {
  const store = createMemoryStore()
  const app = createApp()

  after(() => {
    mock.restoreAll()
  })

  beforeEach(() => {
    mock.restoreAll()
    store.users.length = 0
    store.profiles.length = 0

    mock.method(User, 'findOne', (filter = {}) =>
      store.makeQuery(() => {
        const match = store.users.find((u) => {
          if (filter.email && u.email !== filter.email) return false
          if (filter._id?.$ne && String(u._id) === String(filter._id.$ne)) return false
          return true
        })
        return match ? store.wrapDoc(match, store.users, true) : null
      })
    )

    mock.method(User, 'findById', (id) =>
      store.makeQuery(() => {
        const match = store.users.find((u) => String(u._id) === String(id))
        return match ? store.wrapDoc(match, store.users, true) : null
      })
    )

    mock.method(User, 'find', (filter = {}) =>
      store.makeQuery(() =>
        store.users
          .filter((u) => {
            if (filter.role && u.role !== filter.role) return false
            if (filter.status && u.status !== filter.status) return false
            return true
          })
          .map((u) => store.wrapDoc(u, store.users, true))
      )
    )

    mock.method(User, 'create', async (data) => {
      const now = new Date()
      const doc = {
        _id: data._id || oid(),
        tokenVersion: 0,
        status: USER_STATUS.ACTIVE,
        address: {},
        createdAt: now,
        updatedAt: now,
        ...data,
        email: String(data.email).toLowerCase(),
      }
      store.users.push(doc)
      return store.wrapDoc(doc, store.users, true)
    })

    mock.method(User, 'findByIdAndUpdate', async (id, update) => {
      const u = store.users.find((x) => String(x._id) === String(id))
      if (!u) return null
      if (update?.$inc?.tokenVersion) {
        u.tokenVersion = (u.tokenVersion ?? 0) + update.$inc.tokenVersion
      }
      return store.wrapDoc(u, store.users, true)
    })

    mock.method(User, 'deleteOne', async (filter = {}) => {
      const idx = store.users.findIndex((u) => String(u._id) === String(filter._id))
      if (idx >= 0) store.users.splice(idx, 1)
      return { deletedCount: idx >= 0 ? 1 : 0 }
    })

    mock.method(SupplierProfile, 'create', async (data) => {
      const now = new Date()
      const doc = {
        _id: data._id || oid(),
        status: SUPPLIER_STATUS.PENDING_REVIEW,
        rating: 0,
        reviewCount: 0,
        responseTime: '',
        fulfillRate: 0,
        createdAt: now,
        updatedAt: now,
        ...data,
      }
      store.profiles.push(doc)
      return store.wrapDoc(doc, store.profiles, false)
    })

    mock.method(SupplierProfile, 'findOne', (filter = {}) =>
      store.makeQuery(() => {
        const match = store.profiles.find((p) =>
          filter.user ? String(p.user) === String(filter.user) : true
        )
        return match ? store.wrapDoc(match, store.profiles, false) : null
      })
    )

    mock.method(SupplierProfile, 'findById', (id) =>
      store.makeQuery(() => {
        const match = store.profiles.find((p) => String(p._id) === String(id))
        return match ? store.wrapDoc(match, store.profiles, false) : null
      })
    )

    mock.method(SupplierProfile, 'find', (filter = {}) =>
      store.makeQuery(() =>
        store.profiles
          .filter((p) => (filter.status ? p.status === filter.status : true))
          .map((p) => store.wrapDoc(p, store.profiles, false))
      )
    )

    mock.method(Product, 'aggregate', async () => [])
  })

  const api = (path, { method = 'GET', body, token } = {}) =>
    new Promise((resolve, reject) => {
      const payload = body !== undefined ? Buffer.from(JSON.stringify(body), 'utf8') : null
      const socket = new Socket()
      const req = new IncomingMessage(socket)
      req.method = method
      req.url = `/api${path}`
      req.headers = {
        'content-type': 'application/json',
        ...(payload ? { 'content-length': String(payload.length) } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      }
      if (payload) req.push(payload)
      req.push(null)

      const res = new ServerResponse(req)
      const chunks = []
      res.write = (chunk) => {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
        return true
      }
      const origEnd = res.end.bind(res)
      res.end = (chunk, ...rest) => {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
        const raw = Buffer.concat(chunks).toString('utf8')
        let data = {}
        try { data = raw ? JSON.parse(raw) : {} } catch { data = { raw } }
        resolve({ status: res.statusCode, headers: res.getHeaders(), data })
        return origEnd(undefined, ...rest)
      }

      app(req, res, (err) => {
        if (err) reject(err)
      })
    })

  await t.test('customer registration, login, duplicate rejection, and admin self-reg block', async () => {
    const adminAttempt = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Bad Admin', email: 'badadmin@example.com', password: 'Password123', role: 'admin' },
    })
    assert.equal(adminAttempt.status, 403)

    const reg = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Nimali Perera',
        email: 'Nimali@Example.com',
        password: 'Password123',
        phone: '+94 77 452 8810',
        city: 'Colombo',
        district: 'Colombo',
        addressLine: '12 Flower Road',
      },
    })
    assert.equal(reg.status, 201)
    assert.ok(reg.data.token)
    assert.equal(reg.data.user.email, 'nimali@example.com')
    assert.equal(reg.data.user.role, ROLES.CUSTOMER)
    assert.equal(reg.data.user.password, undefined)

    const dup = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Dup User', email: 'nimali@example.com', password: 'Password123' },
    })
    assert.equal(dup.status, 409)

    const badLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'nimali@example.com', password: 'WrongPassword1' },
    })
    assert.equal(badLogin.status, 401)

    const wrongRoleLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'nimali@example.com', password: 'Password123', expectedRole: 'supplier' },
    })
    assert.equal(wrongRoleLogin.status, 403)

    const goodLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'nimali@example.com', password: 'Password123', expectedRole: 'customer' },
    })
    assert.equal(goodLogin.status, 200)
    assert.ok(goodLogin.data.token)
  })

  await t.test('supplier onboarding flow: starts Pending Review, gated until admin verifies', async () => {
    // Seed an admin account directly
    const adminHash = await hashPassword('AdminPass123')
    await User.create({
      name: 'EventLoop Admin',
      email: 'admin@eventloop.lk',
      password: adminHash,
      role: ROLES.ADMIN,
    })

    const supReg = await api('/auth/register', {
      method: 'POST',
      body: {
        role: 'supplier',
        ownerName: 'Kasun Silva',
        businessName: 'Festive Lights Co.',
        location: 'Colombo 05',
        email: 'festive@example.com',
        phone: '+94 11 250 9999',
        description: 'Stage lighting and backdrops',
        password: 'Password123',
      },
    })
    assert.equal(supReg.status, 201)
    assert.equal(supReg.data.user.role, ROLES.SUPPLIER)
    assert.equal(supReg.data.supplierProfile.status, SUPPLIER_STATUS.PENDING_REVIEW)

    const supToken = supReg.data.token
    const supProfileId = supReg.data.supplierProfile.id

    // Supplier can view own profile while Pending Review
    const meRes = await api('/suppliers/me', { token: supToken })
    assert.equal(meRes.status, 200)
    assert.equal(meRes.data.supplier.status, SUPPLIER_STATUS.PENDING_REVIEW)

    // Public supplier directory hides Pending Review suppliers
    const publicList = await api('/suppliers')
    assert.equal(publicList.status, 200)
    assert.equal(publicList.data.suppliers.length, 0)

    // Verified-only workspace is blocked while Pending Review
    const blockedWorkspace = await api('/suppliers/workspace', { token: supToken })
    assert.equal(blockedWorkspace.status, 403)

    // Admin signs in and verifies the supplier
    const adminLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@eventloop.lk', password: 'AdminPass123' },
    })
    assert.equal(adminLogin.status, 200)
    const adminToken = adminLogin.data.token

    const verifyRes = await api(`/suppliers/${supProfileId}/verification`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: SUPPLIER_STATUS.VERIFIED },
    })
    assert.equal(verifyRes.status, 200)
    assert.equal(verifyRes.data.supplier.status, SUPPLIER_STATUS.VERIFIED)

    // Now verified workspace and public listing succeed
    const openWorkspace = await api('/suppliers/workspace', { token: supToken })
    assert.equal(openWorkspace.status, 200)

    const publicAfter = await api('/suppliers')
    assert.equal(publicAfter.data.suppliers.length, 1)
  })

  await t.test('logout revokes JWT and profile/password updates enforce security', async () => {
    const reg = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Amaya J', email: 'amaya@example.com', password: 'Password123' },
    })
    const token1 = reg.data.token

    const updateRes = await api('/users/me', {
      method: 'PATCH',
      token: token1,
      body: {
        name: 'Amaya Jayawardena',
        city: 'Kandy',
        role: 'admin', // attempted privilege escalation must be ignored
        status: 'Suspended',
      },
    })
    assert.equal(updateRes.status, 200)
    assert.equal(updateRes.data.user.name, 'Amaya Jayawardena')
    assert.equal(updateRes.data.user.city, 'Kandy')
    assert.equal(updateRes.data.user.role, ROLES.CUSTOMER)
    assert.equal(updateRes.data.user.status, USER_STATUS.ACTIVE)

    const pwRes = await api('/users/me/password', {
      method: 'PATCH',
      token: token1,
      body: { currentPassword: 'Password123', newPassword: 'NewPassword456' },
    })
    assert.equal(pwRes.status, 200)
    const token2 = pwRes.data.token
    assert.ok(token2)

    // Old token invalidated after password change
    const staleMe = await api('/auth/me', { token: token1 })
    assert.equal(staleMe.status, 401)

    // New token works, then logout revokes it
    const activeMe = await api('/auth/me', { token: token2 })
    assert.equal(activeMe.status, 200)

    const logoutRes = await api('/auth/logout', { method: 'POST', token: token2 })
    assert.equal(logoutRes.status, 200)

    const afterLogout = await api('/auth/me', { token: token2 })
    assert.equal(afterLogout.status, 401)
  })

  await t.test('role-based access control and admin user suspension', async () => {
    const adminHash = await hashPassword('AdminPass123')
    const adminUser = await User.create({
      name: 'Admin One',
      email: 'admin@eventloop.lk',
      password: adminHash,
      role: ROLES.ADMIN,
    })

    const cust1 = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Cust One', email: 'c1@example.com', password: 'Password123' },
    })
    const cust2 = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Cust Two', email: 'c2@example.com', password: 'Password123' },
    })

    const adminLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@eventloop.lk', password: 'AdminPass123' },
    })
    const adminToken = adminLogin.data.token

    // Unauthenticated blocked
    assert.equal((await api('/users')).status, 401)
    assert.equal((await api('/users/me')).status, 401)

    // Customer blocked from admin & supplier routes
    assert.equal((await api('/users', { token: cust1.data.token })).status, 403)
    assert.equal((await api('/suppliers/me', { token: cust1.data.token })).status, 403)

    // Ownership check on /users/:id
    assert.equal((await api(`/users/${cust1.data.user.id}`, { token: cust1.data.token })).status, 200)
    assert.equal((await api(`/users/${cust2.data.user.id}`, { token: cust1.data.token })).status, 403)
    assert.equal((await api(`/users/${cust2.data.user.id}`, { token: adminToken })).status, 200)

    // Admin cannot suspend another admin
    const adminSuspendAttempt = await api(`/users/${adminUser._id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: USER_STATUS.SUSPENDED },
    })
    assert.equal(adminSuspendAttempt.status, 403)

    // Admin suspends cust1 -> cust1 token immediately rejected and login blocked
    const suspendCust1 = await api(`/users/${cust1.data.user.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: USER_STATUS.SUSPENDED },
    })
    assert.equal(suspendCust1.status, 200)
    assert.equal(suspendCust1.data.user.status, USER_STATUS.SUSPENDED)

    const suspendedMe = await api('/auth/me', { token: cust1.data.token })
    assert.equal(suspendedMe.status, 403)

    const suspendedLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'c1@example.com', password: 'Password123' },
    })
    assert.equal(suspendedLogin.status, 403)
  })
})
