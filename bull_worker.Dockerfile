FROM node:10
WORKDIR /app
COPY package*.json ./
COPY ca-certificate.crt ca-certificate.crt
COPY . .
RUN npm i --only=production
EXPOSE 4000
CMD ["npm", "run", "docker:bull_worker"]