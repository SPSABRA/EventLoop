import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'

// Provide minimal browser globals before importing services
function installMockWindow() {
  const storage = new Map()
  const events = []
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, detail) {
      this.type = type
      this.detail = detail
    }
  }
  globalThis.window = {
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
      clear: () => storage.clear(),
    },
    dispatchEvent: (ev) => events.push(ev.type),
  }
  return { storage, events }
}

const mockEnv = installMockWindow()

const {
  USER_ROLES,
  clearSession,
  getStoredToken,
  getStoredUser,
  syncSessionStores,
} = await import('./authService.js')
const {
  getCurrentCustomer,
  getCurrentSupplier,
  getPlatformAdmins,
} = await import('./accountService.js')

beforeEach(() => {
  mockEnv.storage.clear()
  mockEnv.events.length = 0
})

test('syncSessionStores populates customer identity and clears on clearSession', () => {
  const customer = {
    id: 'cus-1',
    name: 'Nimali Perera',
    email: 'nimali@example.com',
    role: USER_ROLES.CUSTOMER,
    status: 'Active',
    phone: '+94 77 452 8810',
    addressLine: '12 Flower Road',
    city: 'Colombo',
    district: 'Colombo',
    memberSince: '2026-01-01T00:00:00.000Z',
  }

  syncSessionStores(customer)
  assert.equal(getCurrentCustomer()?.id, 'cus-1')
  assert.equal(getCurrentCustomer()?.name, 'Nimali Perera')
  assert.equal(getCurrentSupplier(), null)

  mockEnv.storage.set('eventloop_auth_token_v1', 'jwt-token-123')
  mockEnv.storage.set('eventloop_auth_user_v1', JSON.stringify(customer))
  assert.equal(getStoredToken(), 'jwt-token-123')
  assert.equal(getStoredUser()?.email, 'nimali@example.com')

  clearSession()
  assert.equal(getStoredToken(), null)
  assert.equal(getStoredUser(), null)
  assert.equal(getCurrentCustomer(), null)
})

test('syncSessionStores populates supplier identity with Pending Review status', () => {
  const supplierUser = {
    id: 'usr-sup-1',
    name: 'Kasun Silva',
    email: 'festive@example.com',
    role: USER_ROLES.SUPPLIER,
    status: 'Active',
    phone: '+94 11 250 9999',
  }
  const supplierProfile = {
    id: 'sup-1',
    userId: 'usr-sup-1',
    businessName: 'Festive Lights Co.',
    location: 'Colombo 05',
    status: 'Pending Review',
    email: 'festive@example.com',
    phone: '+94 11 250 9999',
  }

  syncSessionStores(supplierUser, supplierProfile)
  const current = getCurrentSupplier()
  assert.equal(current?.id, 'sup-1')
  assert.equal(current?.name, 'Festive Lights Co.')
  assert.equal(current?.status, 'Pending Review')
  assert.equal(getCurrentCustomer(), null)
})

test('syncSessionStores records admin account and clears customer/supplier pointers', () => {
  const adminUser = {
    id: 'adm-1',
    name: 'EventLoop Admin',
    email: 'admin@eventloop.lk',
    role: USER_ROLES.ADMIN,
    status: 'Active',
    phone: '+94 11 234 5678',
  }

  syncSessionStores(adminUser)
  assert.equal(getCurrentCustomer(), null)
  assert.equal(getCurrentSupplier(), null)
  assert.equal(getPlatformAdmins().length, 1)
  assert.equal(getPlatformAdmins()[0].email, 'admin@eventloop.lk')
})
