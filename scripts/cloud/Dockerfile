# Build for linux/amd64 once. Share this exact image across L20 and A10 hosts.
FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive FNM_DIR=/opt/fnm
RUN apt-get update && apt-get install -y --no-install-recommends \
      curl ca-certificates unzip ffmpeg libvulkan1 libgl1 libegl1 libgles2 libxnvctrl0 \
      fonts-noto-cjk fonts-noto-core fonts-liberation libgbm1 libasound2t64 libxshmfence1 \
    && curl -fsSL https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -o /tmp/chrome.deb \
    && apt-get install -y --no-install-recommends /tmp/chrome.deb \
    && curl -fsSL https://github.com/Schniz/fnm/releases/download/v1.39.0/fnm-linux.zip -o /tmp/fnm.zip \
    && unzip /tmp/fnm.zip -d /usr/local/bin && chmod +x /usr/local/bin/fnm \
    && ffmpeg -hide_banner -encoders | grep -w hevc_nvenc \
    && rm -rf /var/lib/apt/lists/* /tmp/chrome.deb /tmp/fnm.zip
ARG NODE_VERSION
RUN fnm install "${NODE_VERSION}" && fnm default "${NODE_VERSION}"
WORKDIR /opt/astra
COPY package.json package-lock.json ./
RUN fnm exec --using=default npm ci --no-audit --no-fund && chmod -R a+rX /opt/fnm
COPY src/ src/
COPY scripts/film-frame.mjs scripts/film-layers.mjs scripts/film-display.mjs scripts/
COPY scripts/cloud/*.mjs scripts/cloud/
COPY Astra.html ./
ARG REVISION
LABEL astra.revision=$REVISION
RUN id ubuntu >/dev/null 2>&1 || useradd -m ubuntu
USER ubuntu
RUN fnm exec --using=default node --input-type=module -e "import 'playwright'; import './scripts/film-layers.mjs'; import './scripts/cloud/encoder.mjs'"
ENTRYPOINT ["fnm","exec","--using=default","node","scripts/cloud/worker.mjs"]
