# Build with Docker context = repo root (Render default)
# Dockerfile path: ./worker/Dockerfile
FROM docker.io/n8nio/n8n:latest

USER root
COPY worker/scripts /scripts
COPY worker/workflows /workflows
RUN chmod +x /scripts/*.sh /scripts/*.mjs \
  && chown -R node:node /scripts /workflows

USER node

ENTRYPOINT ["tini", "--"]
CMD ["/bin/sh", "/scripts/entrypoint.sh"]
