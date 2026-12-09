FROM node:26.14.0-alpine@sha256:454d0b047f8c94058fee4e5c4c05c6ff84eb61989321c334cbb6f343f295a9eb
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
RUN HUSKY=0 npm ci --omit=dev
COPY .indiekitrc.json ./
EXPOSE 3000
CMD ["./node_modules/.bin/indiekit", "serve"]
