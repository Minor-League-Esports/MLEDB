FROM node:10
WORKDIR /app
COPY package*.json ./
COPY . .
RUN npm i
EXPOSE 4000
CMD ["npm", "run", "docker:bull_worker"]