# From ../Dockerfile_12
FROM node:erbium

WORKDIR /app
COPY package*.json ./
COPY . ./

RUN npm ci
RUN npm run build

# From ../service-templates.yml
CMD ["node", "./dist/bot.index.js"]