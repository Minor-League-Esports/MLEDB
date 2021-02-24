FROM node:erbium

LABEL "com.datadoghq.ad.logs"='[{"source": "worker", "service": "mledb"}]'

WORKDIR /app
COPY package*.json ./
COPY . .
RUN npm i --only=production
RUN npm run build
CMD ["node", "./dist/jobs.index.js"]