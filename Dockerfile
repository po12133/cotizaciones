# Sitio estático cotizaciones.amicornios.com (Coolify · Build Pack: Dockerfile · Base Directory: / · Port: 80).
# nginx "alpine-slim" no incluye los módulos xslt/geoip/image-filter, así que no trae libxslt ni libgd.
# "apk upgrade" aplica los parches de Alpine publicados después de la imagen base.
FROM nginx:alpine-slim
RUN apk upgrade --no-cache
COPY --chown=nginx:nginx . /usr/share/nginx/html
# La configuración viaja con el sitio y se mueve a su lugar para que no quede publicada.
RUN mv /usr/share/nginx/html/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
