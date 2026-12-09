FROM node:24.23.0-alpine@sha256:c20202e30389495313c0525dea9595a486ff2b09dda6bdf40bf95706e2498a54
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
RUN HUSKY=0 npm ci --omit=dev
COPY .indiekitrc.json ./
EXPOSE 3000
CMD ["./node_modules/.bin/indiekit", "serve"]
