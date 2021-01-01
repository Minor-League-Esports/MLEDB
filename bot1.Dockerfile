# From ../Dockerfile_12
FROM node:erbium

WORKDIR /app
COPY package*.json ./
COPY . ./

RUN npm ci
RUN npm run build
ENV bot=ProofOfConcept
VOLUME "./volumes/db:/app/volumes/db"
# From ../service-templates.yml
RUN ls -la
RUN ls -la ./dist
CMD ["node", "./dist/bot.index.js"]