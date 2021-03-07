FROM node:erbium

WORKDIR /app
COPY package*.json ./
COPY . .
RUN npm i --only=production
RUN npm run build
CMD ["node", "./dist/jobs.index.js"]