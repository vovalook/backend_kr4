// server_mongo.js
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

// 🔌 Подключение к MongoDB
const MONGO_URI = 'mongodb+srv://postgres:1234@cluster0.bhzletl.mongodb.net/practice20?retryWrites=true&w=majority';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ MongoDB подключен'))
  .catch(err => console.error('❌ Ошибка подключения к MongoDB:', err));

// 🗃 Схема Пользователя
const userSchema = new mongoose.Schema({
  id: { type: Number, unique: true },
  first_name: { type: String, required: true },
  last_name: { type: String, required: true },
  age: { type: Number, required: true },
  created_at: { type: Number, default: () => Math.floor(Date.now() / 1000) },
  updated_at: { type: Number, default: () => Math.floor(Date.now() / 1000) }
}, { versionKey: false });

// 🔄 Хук для автоматической генерации ID (исправленный - без next в async)
userSchema.pre('save', async function() {
  if (this.isNew) {
    const lastUser = await this.constructor.findOne().sort({ id: -1 });
    this.id = lastUser ? lastUser.id + 1 : 1;
  }
});

// 🔄 Хук для автообновления updated_at при PATCH (исправленный)
userSchema.pre('findOneAndUpdate', async function() {
  const update = { updated_at: Math.floor(Date.now() / 1000) };
  this.setUpdate(update);
});

const User = mongoose.model('User', userSchema);

// 🌐 Маршруты API (Practice 20)
// 1. POST /api/users - Создание
app.post('/api/users', async (req, res) => {
  try {
    const user = new User(req.body);
    await user.save();
    res.status(201).json(user);
  } catch (err) {
    console.error('Error creating user:', err);
    res.status(400).json({ error: err.message });
  }
});

// 2. GET /api/users - Список
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find().sort({ id: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. GET /api/users/:id - Конкретный пользователь
app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findOne({ id: parseInt(req.params.id) });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. PATCH /api/users/:id - Обновление
app.patch('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
      { id: parseInt(req.params.id) },
      req.body,
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 5. DELETE /api/users/:id - Удаление
app.delete('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findOneAndDelete({ id: parseInt(req.params.id) });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🚀 Запуск на порту 3001
const PORT = 3001;
app.listen(PORT, () => console.log(`🌐 MongoDB сервер запущен: http://localhost:${PORT}`));