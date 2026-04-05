FROM node:20-slim

RUN apt-get update && apt-get upgrade -y && apt-get clean
RUN apt install -y sqlite3

WORKDIR /app

COPY . .

RUN npm install --include=dev --save-dev tsx

CMD ["npm", "run", "dev"]
