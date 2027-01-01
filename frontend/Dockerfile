FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx.render.conf.template /etc/nginx/render.conf.template
COPY render-entrypoint.sh /usr/local/bin/apnacart-entrypoint
RUN chmod +x /usr/local/bin/apnacart-entrypoint
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80 10000
ENTRYPOINT ["/usr/local/bin/apnacart-entrypoint"]
CMD ["nginx", "-g", "daemon off;"]
