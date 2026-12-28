# Solo sirve dist/: la Pi 3 no tiene memoria para compilar.
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY dist /usr/share/nginx/html
