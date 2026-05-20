// server.js
const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');

const app = express();
app.use(express.json());

// 🔌 Подключение к PostgreSQL
// ⚠️ Замени пароль/БД на свои, если они отличаются
const sequelize = new Sequelize('postgres', 'postgres', '1996', {
  host: 'localhost',
  dialect: 'postgres',
  logging: false, // Отключить вывод SQL-запросов в консоль
});

// Проверка соединения
sequelize.authenticate()
  .then(() => console.log('✅ PostgreSQL подключен'))
  .catch(err => console.error('❌ Ошибка подключения:', err));

// 🗃 Модель Пользователя
const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  first_name: { type: DataTypes.STRING, allowNull: false },
  last_name: { type: DataTypes.STRING, allowNull: false },
  age: { type: DataTypes.INTEGER, allowNull: false },
  // В задании указан тип Timestamp, но описание "в unix". 
  // Храним как INTEGER (epoch seconds) для удобства работы с фронтендом.
  created_at: { type: DataTypes.INTEGER, defaultValue: () => Math.floor(Date.now() / 1000) },
  updated_at: { type: DataTypes.INTEGER, defaultValue: () => Math.floor(Date.now() / 1000) },
}, {
  timestamps: false, // Отключаем стандартные createdAt/updatedAt от Sequelize
  tableName: 'users',
});

// 🔄 Хук для автоматического обновления updated_at при PATCH
User.beforeUpdate((user) => {
  user.updated_at = Math.floor(Date.now() / 1000);
});

// 🌐 Маршруты API
// 1. POST /api/users - Создание
app.post('/api/users', async (req, res) => {
  try {
    const user = await User.create(req.body);
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. GET /api/users - Список всех
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.findAll({ order: [['id', 'ASC']] });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. GET /api/users/:id - Конкретный пользователь
app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. PATCH /api/users/:id - Обновление
app.patch('/api/users/:id', async (req, res) => {
  try {
    const [updatedCount] = await User.update(req.body, { where: { id: req.params.id } });
    if (updatedCount === 0) return res.status(404).json({ error: 'User not found' });
    const updatedUser = await User.findByPk(req.params.id);
    res.json(updatedUser);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 5. DELETE /api/users/:id - Удаление
app.delete('/api/users/:id', async (req, res) => {
  try {
    const deletedCount = await User.destroy({ where: { id: req.params.id } });
    if (deletedCount === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🚀 Запуск сервера
const PORT = process.env.PORT || 3000;
sequelize.sync({ alter: true }) // Автоматически создаст/обновит таблицы
  .then(() => {
    console.log('📦 База данных синхронизирована');
    app.listen(PORT, () => console.log(`🌐 Сервер запущен: http://localhost:${PORT}`));
  });