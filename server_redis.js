// server_redis.js
const express = require('express');
const { createClient } = require('redis');

const app = express();
app.use(express.json());

// 🔌 Redis клиент (v4 syntax)
const redisClient = createClient({ url: 'redis://127.0.0.1:6379' });
redisClient.on('error', err => console.error('❌ Redis error:', err));

// ⏱️ TTL в секундах (строго по методичке)
const USERS_CACHE_TTL = 60;    // 1 минута
const PRODUCTS_CACHE_TTL = 600; // 10 минут

// 🗃️ Данные в памяти (как в примере из методички)
let users = [];
let products = [];

// 🚀 Инициализация сервера
async function startServer() {
  await redisClient.connect();
  console.log('✅ Redis подключен');

  const PORT = 3002;
  app.listen(PORT, () => console.log(` Сервер с кэшированием запущен: http://localhost:${PORT}`));
}

// 📦 Middleware для чтения из кэша
function cacheMiddleware(keyBuilder, ttl) {
  return async (req, res, next) => {
    try {
      const key = keyBuilder(req);
      const cached = await redisClient.get(key);
      if (cached) {
        return res.json({ source: 'cache', data: JSON.parse(cached) });
      }
      // Если нет в кэше, запоминаем ключ и TTL для сохранения позже
      req.cacheKey = key;
      req.cacheTTL = ttl;
      next();
    } catch (err) {
      console.error('Cache read error:', err);
      next(); // В случае ошибки Redis продолжаем без кэша
    }
  };
}

//  Сохранение ответа в кэш
async function saveToCache(key, data, ttl) {
  try {
    await redisClient.set(key, JSON.stringify(data), { EX: ttl });
  } catch (err) {
    console.error('Cache save error:', err);
  }
}

// 🧹 Инвалидация кэша (очистка при изменении данных)
async function invalidateUsersCache() {
  await redisClient.del('users:all');
  const keys = await redisClient.keys('users:*');
  if (keys.length) await redisClient.del(keys);
}

async function invalidateProductsCache() {
  await redisClient.del('products:all');
  const keys = await redisClient.keys('products:*');
  if (keys.length) await redisClient.del(keys);
}

// 🌐 Маршруты (строго по таблице из методички)

// 1. GET /api/users (кэш 1 мин)
app.get('/api/users', cacheMiddleware(() => 'users:all', USERS_CACHE_TTL), async (req, res) => {
  await saveToCache(req.cacheKey, users, req.cacheTTL);
  res.json({ source: 'server', data: users });
});

// 2. GET /api/users/:id (кэш 1 мин)
app.get('/api/users/:id', cacheMiddleware(req => `users:${req.params.id}`, USERS_CACHE_TTL), async (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  await saveToCache(req.cacheKey, user, req.cacheTTL);
  res.json({ source: 'server', data: user });
});

// 3. GET /api/products (кэш 10 мин)
app.get('/api/products', cacheMiddleware(() => 'products:all', PRODUCTS_CACHE_TTL), async (req, res) => {
  await saveToCache(req.cacheKey, products, req.cacheTTL);
  res.json({ source: 'server', data: products });
});

// 4. GET /api/products/:id (кэш 10 мин)
app.get('/api/products/:id', cacheMiddleware(req => `products:${req.params.id}`, PRODUCTS_CACHE_TTL), async (req, res) => {
  const product = products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  await saveToCache(req.cacheKey, product, req.cacheTTL);
  res.json({ source: 'server', data: product });
});

// 🛠️ Маршруты для изменения данных (чтобы тестировать очистку кэша)
app.post('/api/users', async (req, res) => {
  const newUser = { id: String(users.length + 1), ...req.body };
  users.push(newUser);
  await invalidateUsersCache();
  res.status(201).json(newUser);
});

app.patch('/api/users/:id', async (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  Object.assign(user, req.body);
  await invalidateUsersCache();
  res.json(user);
});

app.post('/api/products', async (req, res) => {
  const newProduct = { id: String(products.length + 1), ...req.body };
  products.push(newProduct);
  await invalidateProductsCache();
  res.status(201).json(newProduct);
});

startServer().catch(console.error);