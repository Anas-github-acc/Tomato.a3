# The build stage runs natively and cross-compiles, so arm64 images need no QEMU.
FROM --platform=$BUILDPLATFORM golang:1.23-bookworm AS build
ARG BUILDARCH
ARG TARGETARCH
WORKDIR /src
# h3-go is a cgo binding, so cross-builds need a C toolchain for the target.
RUN set -e; \
    if [ "$TARGETARCH" != "$BUILDARCH" ]; then \
        case "$TARGETARCH" in \
            arm64) pkgs="gcc-aarch64-linux-gnu libc6-dev-arm64-cross" ;; \
            amd64) pkgs="gcc-x86-64-linux-gnu libc6-dev-amd64-cross" ;; \
            *) echo "unsupported TARGETARCH: $TARGETARCH" >&2; exit 1 ;; \
        esac; \
        apt-get update; \
        apt-get install -y --no-install-recommends $pkgs; \
    fi
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN set -e; \
    if [ "$TARGETARCH" != "$BUILDARCH" ]; then \
        case "$TARGETARCH" in \
            arm64) export CC=aarch64-linux-gnu-gcc ;; \
            amd64) export CC=x86_64-linux-gnu-gcc ;; \
        esac; \
    fi; \
    CGO_ENABLED=1 GOOS=linux GOARCH="$TARGETARCH" go build -trimpath -tags netgo,osusergo \
        -ldflags='-s -w -linkmode external -extldflags "-static"' -o /out/server ./cmd/server

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/server /server
EXPOSE 8080
ENTRYPOINT ["/server"]
