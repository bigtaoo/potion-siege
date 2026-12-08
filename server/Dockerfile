# The telemetry collector (server/collector.mjs and its modules, copied in by CI); the backup
# service (backup.mjs) runs from the same image. No dependencies. The image is pinned to one
# Node release: a rebuild does not pick up a new one unasked (bump it here).
FROM node:22.23.4-alpine
WORKDIR /app
# every module CI sent (server/ci-deploy.sh takes only plain <name>.mjs files at its root)
COPY *.mjs ./
# compose bind-mounts ./data here; without it, node could not create the directory itself
RUN mkdir /data && chown node:node /data
USER node
ENV PORT=8787 COLLECTOR_DIR=/data
EXPOSE 8787
CMD ["node", "collector.mjs"]
