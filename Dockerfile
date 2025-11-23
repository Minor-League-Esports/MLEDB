FROM node:dubnium
WORKDIR /app
COPY package*.json ./
COPY ca-certificate.crt ca-certificate.crt
COPY . .
RUN npm i