# From ../Dockerfile_12
FROM node:erbium

LABEL "com.datadoghq.ad.logs"='[{"source": "bot", "service": "mledb"}]'

WORKDIR /app
COPY package*.json ./
COPY . ./

RUN npm i --only=production
RUN npm run build

# From ../service-templates.yml
CMD ["node", "./dist/bot.index.js"]