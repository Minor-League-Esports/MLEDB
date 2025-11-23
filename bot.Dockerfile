# From ../Dockerfile_12
FROM node:erbium

WORKDIR /app
COPY package*.json ./
COPY ca-certificate.crt ca-certificate.crt
COPY . ./

RUN npm i --only=production
RUN npm run build

# From ../service-templates.yml
CMD ["node", "./dist/bot.index.js"]