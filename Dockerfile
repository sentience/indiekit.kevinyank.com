FROM node:26.15.0-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
RUN HUSKY=0 npm ci --omit=dev
COPY .indiekitrc.json ./
EXPOSE 3000
CMD ["./node_modules/.bin/indiekit", "serve"]
