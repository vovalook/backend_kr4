const express = require('express');
const app = express();

// Читаем ID и PORT из переменных окружения (будем задавать их в docker-compose)
const SERVER_ID = process.env.SERVER_ID || 'unknown';
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.json({
        message: 'Docker App Response',
        server: SERVER_ID,
        port: PORT,
        timestamp: new Date().toISOString()
    });
});

// Слушаем на 0.0.0.0, чтобы быть доступными внутри Docker-сети
app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Server ${SERVER_ID} started on port ${PORT}`);
});