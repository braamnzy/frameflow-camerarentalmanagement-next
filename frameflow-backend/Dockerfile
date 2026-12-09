FROM golang:1.22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache git ca-certificates tzdata
COPY go.mod go.sum* ./
RUN go mod tidy && go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /frameflow-api ./cmd/api

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata && mkdir -p /app/uploads/ktp
WORKDIR /app
COPY --from=builder /frameflow-api /app/frameflow-api
ENV PORT=8080
EXPOSE 8080
CMD ["/app/frameflow-api"]
