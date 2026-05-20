const express = require('express');
const app = express();
const PORT = 8081; // Фиксированный порт для второго сервера

app.get('/', (req, res) => {
    res.json({ 
        server: "LB Server 2", 
        port: PORT, 
        timestamp: new Date() 
    });
});

app.listen(PORT, () => console.log(`🟢 Server 2 running on port ${PORT}`));