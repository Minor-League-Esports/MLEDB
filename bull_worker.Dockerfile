FROM node:10
WORKDIR /app
COPY package*.json ./
RUN ls -la
COPY . .
RUN npm i && npm run build
EXPOSE 4000
CMD ["node", "dist/jobs.index.js"]