
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const app = createApp();
let server;
let base;

test.before(async () => {
  server = app.listen(0);

  await new Promise(resolve =>
    server.once('listening', resolve)
  );

  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) {
    await new Promise(resolve =>
      server.close(resolve)
    );
  }
});

async function request(method, path, body) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      'content-type': 'application/json'
    },
    ...(body === undefined
      ? {}
      : { body: JSON.stringify(body) })
  });

  return {
    status: response.status,
    data: await response.json()
  };
}

test('health endpoint is public', async () => {
  const result = await request(
    'GET',
    '/api/health'
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.status, 'ok');
});

for (const [method, path] of [
  ['POST', '/api/products'],
  ['PATCH', '/api/products/507f1f77bcf86cd799439011'],
  ['GET', '/api/cart/items'],
  ['POST', '/api/cart/items'],
  ['PATCH', '/api/cart/items/test'],
  ['DELETE', '/api/cart/items/test'],
  ['DELETE', '/api/cart'],
  ['POST', '/api/orders/checkout'],
  ['GET', '/api/orders'],
  ['GET', '/api/rentals'],
  ['POST', '/api/rentals'],
  ['PATCH', '/api/rentals/507f1f77bcf86cd799439011/approve'],
  ['GET', '/api/admin/users'],
  ['GET', '/api/suppliers/me/orders']
]) {
  test(
    `${method} ${path} rejects unauthenticated access`,
    async () => {
      const result = await request(
        method,
        path,
        ['POST', 'PATCH'].includes(method)
          ? {}
          : undefined
      );

      assert.equal(result.status, 401);
    }
  );
}

for (const [startDate, endDate] of [
  ['2026-02-30', '2026-03-02'],
  ['2020-01-01', '2020-01-02'],
  ['2027-04-30', '2027-04-29']
]) {
  test(
    `rental availability rejects invalid/past dates ${startDate}`,
    async () => {
      const q = new URLSearchParams({
        productId: '507f1f77bcf86cd799439011',
        startDate,
        endDate,
        quantity: '1'
      });

      const result = await request(
        'GET',
        `/api/rentals/availability?${q}`
      );

      assert.equal(result.status, 400);
    }
  );
}
