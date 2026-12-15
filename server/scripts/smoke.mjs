// Read-only smoke check for a deployed EMFBAI API.
// Set API_URL to the public base URL, for example:
//   API_URL=https://emfbai-api.onrender.com/api npm run smoke
// Optionally set SMOKE_EMAIL and SMOKE_PASSWORD to also verify JWT login.

const baseUrl = (process.env.API_URL || 'http://localhost:4000/api').replace(/\/+$/, '');

async function check(name, path, { token } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, { headers });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.ok !== true) {
    throw new Error(`${name}: ${payload?.error || `HTTP ${response.status}`}`);
  }
  console.log(`PASS ${name}`);
  return payload.data;
}

try {
  await check('health', '/health');
  await check('categories', '/categories');
  await check('items', '/items?pageSize=3');

  const email = process.env.SMOKE_EMAIL;
  const password = process.env.SMOKE_PASSWORD;
  if (email && password) {
    const login = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const payload = await login.json().catch(() => null);
    if (!login.ok || payload?.ok !== true) {
      throw new Error(`login: ${payload?.error || `HTTP ${login.status}`}`);
    }
    console.log('PASS login');
    await check('me', '/auth/me', { token: payload.data.token });
  }

  console.log('Smoke check passed.');
} catch (error) {
  console.error(`FAIL ${error.message}`);
  process.exitCode = 1;
}
