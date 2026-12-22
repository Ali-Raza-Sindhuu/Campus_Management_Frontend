# Northbridge website (React). Backend docs/06.
# Normally built inside the all-in-one image (Campus_Management_Backend/docker-compose.yml).
# Standalone: docker build -t northbridge-web --build-arg VITE_API_BASE_URL=https://api.example.edu.pk/api/v1 .
#             docker run -p 8081:80 northbridge-web

FROM node:22-bookworm-slim AS build
WORKDIR /web
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Relative by default: the API serves this site on the same address.
ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /web/dist /usr/share/nginx/html
EXPOSE 80
