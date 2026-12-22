FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
RUN HUSKY=0 npm ci --omit=dev
COPY .indiekitrc.json ./
EXPOSE 3000
CMD ["./node_modules/.bin/indiekit", "serve"]
