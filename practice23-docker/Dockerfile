# Берем легкий образ Node.js
FROM node:18-alpine

# Создаем рабочую папку в контейнере
WORKDIR /app

# Копируем package.json и устанавливаем зависимости
COPY package*.json ./
RUN npm install --production

# Копируем остальной код
COPY . .

# Открываем порт 3000
EXPOSE 3000

# Команда запуска
CMD ["node", "server.js"]