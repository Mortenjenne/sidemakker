# The app as it runs on the server. It is built and tested first (pnpm build), and copied in here
# as it is, so what goes live is exactly what was tested.
FROM node:26-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e

ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY .next/standalone ./

LABEL app=sidemakker
ARG APP_VERSION=local
ENV APP_VERSION=$APP_VERSION

# Not the administrator, and nothing in here belongs to it, so the app can't change itself.
USER node
EXPOSE 3000
CMD ["node", "server.js"]
