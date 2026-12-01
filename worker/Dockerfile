FROM docker.io/n8nio/n8n:latest

USER root
COPY scripts /scripts
COPY workflows /workflows
RUN chmod +x /scripts/*.sh /scripts/*.mjs \
  && chown -R node:node /scripts /workflows

USER node

# Import weekly jobs workflow, then start n8n
ENTRYPOINT ["tini", "--"]
CMD ["/bin/sh", "/scripts/entrypoint.sh"]
