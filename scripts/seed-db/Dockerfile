FROM node:20-alpine

WORKDIR /app

# Install mysql client for health-check helper (optional)
RUN apk add --no-cache mysql-client

COPY package.json .
RUN npm install --production

COPY seed.js .

CMD ["node", "seed.js"]
