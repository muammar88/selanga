FROM node:20.20-bookworm-slim AS worker-build

WORKDIR /app

# Prisma detects its native engine when generating the client. Match the
# Bookworm/OpenSSL 3 runtime rather than falling back to an OpenSSL 1.1 engine.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

COPY Backend/package*.json ./
RUN npm ci --cache /tmp/npm-cache && rm -rf /tmp/npm-cache

COPY Backend/nest-cli.json Backend/tsconfig.json Backend/tsconfig.build.json Backend/prisma.config.ts ./
COPY Backend/prisma ./prisma

ARG DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build
ENV DATABASE_URL=$DATABASE_URL
RUN npx prisma generate

COPY Backend/src ./src
RUN npm run build \
    && npm prune --omit=dev \
    && npm cache clean --force

FROM node:20.20-bookworm-slim AS runtime

ARG BUILD_REVISION=unknown
ARG FLUTTER_VERSION=3.47.1
ARG FLUTTER_REVISION=6655482ec06e547f90abf8ae7590466f4415978d
ARG ANDROID_CMDLINE_TOOLS_BUILD=11076708
ARG ANDROID_PLATFORM=android-36
ARG ANDROID_BUILD_TOOLS=36.0.0
ARG ANDROID_NDK_VERSION=28.2.13676358
ARG ANDROID_CMAKE_VERSION=3.22.1

LABEL org.opencontainers.image.revision=$BUILD_REVISION

ENV DEBIAN_FRONTEND=noninteractive \
    JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64 \
    ANDROID_SDK_ROOT=/opt/android-sdk \
    ANDROID_HOME=/opt/android-sdk \
    FLUTTER_ROOT=/opt/flutter \
    FLUTTER_BIN=/opt/flutter/bin/flutter \
    GRADLE_USER_HOME=/app/cache/gradle \
    PUB_CACHE=/app/cache/pub \
    TMPDIR=/tmp \
    PATH=/opt/flutter/bin:/opt/android-sdk/cmdline-tools/latest/bin:/opt/android-sdk/platform-tools:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
      ca-certificates \
      curl \
      git \
      libglu1-mesa \
      openjdk-17-jdk-headless \
      procps \
      tini \
      unzip \
      wget \
      xz-utils \
      zip \
    && rm -rf /var/lib/apt/lists/*

RUN mkdir -p "${ANDROID_SDK_ROOT}/cmdline-tools" \
    && curl -fsSL \
      "https://dl.google.com/android/repository/commandlinetools-linux-${ANDROID_CMDLINE_TOOLS_BUILD}_latest.zip" \
      -o /tmp/android-commandline-tools.zip \
    && unzip -q /tmp/android-commandline-tools.zip -d "${ANDROID_SDK_ROOT}/cmdline-tools" \
    && mv "${ANDROID_SDK_ROOT}/cmdline-tools/cmdline-tools" "${ANDROID_SDK_ROOT}/cmdline-tools/latest" \
    && rm /tmp/android-commandline-tools.zip \
    && yes | sdkmanager --sdk_root="${ANDROID_SDK_ROOT}" --licenses >/dev/null \
    && sdkmanager --sdk_root="${ANDROID_SDK_ROOT}" \
      "platform-tools" \
      "platforms;android-34" \
      "platforms;android-35" \
      "platforms;${ANDROID_PLATFORM}" \
      "build-tools;${ANDROID_BUILD_TOOLS}" \
      "ndk;${ANDROID_NDK_VERSION}" \
      "cmake;${ANDROID_CMAKE_VERSION}" \
    && chmod -R a+rX /opt/android-sdk

# Establish ownership before installing Flutter. Changing ownership of the
# installed SDK in a later layer would duplicate its contents in the image.
RUN groupadd --gid 10001 selanga \
    && useradd --uid 10001 --gid 10001 --create-home --shell /usr/sbin/nologin selanga \
    && install -d -o 10001 -g 10001 \
      /app \
      /app/private-storage \
      /app/cache/gradle \
      /app/cache/pub \
      /home/selanga/.android \
      /opt/flutter

WORKDIR /app

COPY --from=worker-build --chown=10001:10001 /app/package*.json ./
COPY --from=worker-build --chown=10001:10001 /app/node_modules ./node_modules
COPY --from=worker-build --chown=10001:10001 /app/prisma ./prisma
COPY --from=worker-build --chown=10001:10001 /app/dist ./dist

ENV HOME=/home/selanga
USER 10001:10001

RUN git clone --depth 1 --branch "${FLUTTER_VERSION}" \
      https://github.com/flutter/flutter.git "${FLUTTER_ROOT}" \
    && test "$(git -C "${FLUTTER_ROOT}" rev-parse HEAD)" = "${FLUTTER_REVISION}" \
    && flutter config --no-analytics \
    && flutter precache --android

COPY --chown=10001:10001 Mobile/pubspec.yaml Mobile/pubspec.lock /tmp/mobile/
RUN cd /tmp/mobile \
    && flutter pub get \
    && rm -rf /tmp/mobile

# Release compilation memory when each queued build finishes.
ENV NODE_ENV=production \
    GRADLE_OPTS=-Dorg.gradle.daemon=false \
    PRIVATE_STORAGE_ROOT=/app/private-storage

STOPSIGNAL SIGTERM
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "dist/mobile-build/worker"]
