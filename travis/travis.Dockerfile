ARG BASE_IMAGE
# From ../Dockerfile_12
FROM node:erbium-alpine AS BUILD_IMAGE

WORKDIR /app
COPY package*.json ./
COPY . ./

RUN    npm i --no-progress yarn@1.17.0 \
    && yarn --prod --flat --non-interactive --link-duplicates \
    && yarn run build \
    && yarn cache clean

# aws-sdk is fucking huge, we literally just need s3
# RUN npm run build

FROM node:erbium-alpine AS APP_IMAGE

WORKDIR /app

COPY --from=BUILD_IMAGE /app/dist /app/dist
COPY --from=BUILD_IMAGE /app/node_modules /app/node_modules
COPY ca-certificate.crt ca-certificate.crt

FROM $BASE_IMAGE AS BOT_IMAGE
CMD node ./dist/bot.index.js

FROM $BASE_IMAGE AS GQL_IMAGE
CMD node ./dist/gql.index.js

FROM $BASE_IMAGE AS WORKER_IMAGE
CMD node ./dist/jobs.index.js
