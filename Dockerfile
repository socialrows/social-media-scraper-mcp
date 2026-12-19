FROM node:22-alpine
WORKDIR /app
COPY package.json index.js install.js tools.json ./
USER node
ENTRYPOINT ["node", "index.js"]
