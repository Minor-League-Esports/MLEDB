FROM node:dubnium
WORKDIR /app
COPY package*.json ./
COPY . .
RUN npm i