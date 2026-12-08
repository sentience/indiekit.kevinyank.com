FROM node:22.18.0-alpine3.22@sha256:1b2479dd35a99687d6638f5976fd235e26c5b37e8122f786fcd5fe231d63de5b
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
RUN HUSKY=0 npm ci --omit=dev
COPY .indiekitrc.json ./
EXPOSE 3000
CMD ["./node_modules/.bin/indiekit", "serve"]
