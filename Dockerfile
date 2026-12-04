FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir .runtime && npm install --prefix .runtime --ignore-scripts --omit=optional --no-audit --no-fund node-llama-cpp@3.22.4 @node-llama-cpp/linux-x64@3.22.4
ADD https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf /app/.runtime/model.gguf
RUN echo "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db  /app/.runtime/model.gguf" | sha256sum -c - && chmod 644 /app/.runtime/model.gguf
COPY package.json server.mjs llm.mjs ./
COPY dist ./dist
ENV HOST=0.0.0.0
ENV PORT=4821
EXPOSE 4821
USER node
CMD ["node","server.mjs"]
