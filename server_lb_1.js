const express = require('express');
const app = express();
const PORT = 8080; // Фиксированный порт для этого сервера

app.get('/', (req, res) => {
    res.json({ 
        server: "LB Server 1", 
        port: PORT, 
        timestamp: new Date() 
    });
});

app.listen(PORT, () => console.log(` Server 1 running on port ${PORT}`));