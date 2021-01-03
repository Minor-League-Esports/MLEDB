FROM node:dubnium
WORKDIR /app
COPY package*.json ./
COPY . .
RUN npm ci
RUN npm run build
CMD ["node", "./dist/worker.index.js"]