#!/bin/sh
mkdir -p /etc/nginx/certs

if [ ! -f /etc/nginx/certs/cert.pem ]; then
  openssl req -x509 -newkey rsa:2048 -nodes \
    -keyout /etc/nginx/certs/key.pem \
    -out /etc/nginx/certs/cert.pem \
    -days 365 \
    -subj "/C=FR/ST=France/L=Paris/O=Transcendence/CN=localhost"
fi

nginx -g "daemon off;"
