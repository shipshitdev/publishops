#!/usr/bin/env bash
set -Eeuo pipefail

readonly artifact_bucket="relaypress-production-deploy-948918267147-us-west-1"
readonly artifact_region="us-west-1"
readonly parameter_region="us-east-1"
readonly parameter_path="/shipshit/production/relaypress/"
readonly image_key="${1:-}"
readonly sha="${2:-}"

if [[ ! "$sha" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Expected a full lowercase Git SHA as the second argument" >&2
  exit 2
fi
if [[ "$image_key" != "images/api-publishops-dev-${sha}.tar.gz" ]]; then
  echo "Image key does not match the requested Git SHA" >&2
  exit 2
fi

readonly image="api-publishops-dev:${sha}"
readonly container="api-publishops-dev"
readonly candidate="${container}-candidate"
readonly previous="${container}-previous"
readonly network="shipshit"
readonly port="3006"
readonly environment_directory="/etc/relaypress"
readonly environment_file="${environment_directory}/production.env"
readonly artifact_directory="/var/lib/relaypress"

install -d -m 700 "$environment_directory" "$artifact_directory"
umask 077
temporary_environment="$(mktemp "${environment_directory}/production.env.XXXXXX")"
artifact_file="$(mktemp "${artifact_directory}/api-publishops-dev.XXXXXX.tar.gz")"
trap 'rm -f "$temporary_environment" "$artifact_file"' EXIT

reclaim_docker_space() {
  echo "Docker disk usage before reclaim:"
  docker system df || true
  docker container prune -f || true
  docker builder prune -f || true
  docker image prune -f || true
  docker image prune -af --filter "until=24h" || true
  docker network prune -f || true
  echo "Docker disk usage after reclaim:"
  docker system df || true
}

parameter_rows="$(
  aws ssm get-parameters-by-path \
    --path "$parameter_path" \
    --recursive \
    --with-decryption \
    --region "$parameter_region" \
    --query "Parameters[].[Name,Value]" \
    --output text
)"
if [[ -z "$parameter_rows" || "$parameter_rows" == "None" ]]; then
  echo "No SSM parameters found under ${parameter_path}" >&2
  exit 1
fi

declare -A seen_keys=()
while IFS=$'\t' read -r parameter_name parameter_value; do
  [[ -n "$parameter_name" ]] || continue
  if [[ "$parameter_name" != /* ]]; then
    echo "SSM values must be single-line strings" >&2
    exit 1
  fi
  parameter_key="${parameter_name##*/}"
  if [[ ! "$parameter_key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
    echo "Invalid environment key from SSM: ${parameter_key}" >&2
    exit 1
  fi
  if [[ -n "${seen_keys[$parameter_key]:-}" ]]; then
    echo "Duplicate SSM parameter leaf: ${parameter_key}" >&2
    exit 1
  fi
  seen_keys["$parameter_key"]=1
  printf '%s=%s\n' "$parameter_key" "$parameter_value" >>"$temporary_environment"
done <<<"$parameter_rows"

required_keys=(
  DATABASE_URL
  PUBLISHOPS_AGENT_TOKEN
  CORS_ORIGINS
  PUBLIC_WEB_URL
  BETTER_AUTH_ENABLED
  BETTER_AUTH_URL
  BETTER_AUTH_SECRET
  BETTER_AUTH_ALLOWED_EMAILS
  BETTER_AUTH_TRUSTED_ORIGINS
  AUTH_EMAIL_FROM
  RESEND_API_KEY
  RESEND_FROM
  VERCEL_TOKEN
  VERCEL_TEAM_ID
  VERCEL_PUBLIC_PROJECT_ID
)
for required_key in "${required_keys[@]}"; do
  if [[ -z "${seen_keys[$required_key]:-}" ]]; then
    echo "Required SSM parameter is missing: ${parameter_path}${required_key}" >&2
    exit 1
  fi
done

printf '%s\n' \
  "NODE_ENV=production" \
  "PORT=${port}" \
  "NODE_EXTRA_CA_CERTS=/etc/ssl/certs/aws-rds-global-bundle.pem" \
  >>"$temporary_environment"
install -m 600 "$temporary_environment" "$environment_file"

reclaim_docker_space
docker network inspect "$network" >/dev/null
aws s3 cp \
  "s3://${artifact_bucket}/${image_key}" \
  "$artifact_file" \
  --region "$artifact_region" \
  --only-show-errors

gzip -dc "$artifact_file" | docker load >/dev/null
docker image inspect "$image" >/dev/null

docker run --rm \
  --network "$network" \
  --env-file "$environment_file" \
  --memory 512m \
  --cpus 0.75 \
  "$image" \
  bun run --cwd apps/api db:deploy

docker rm -f "$candidate" >/dev/null 2>&1 || true
docker run -d \
  --name "$candidate" \
  --network "$network" \
  --env-file "$environment_file" \
  --restart no \
  --memory 384m \
  --memory-swap 384m \
  --cpus 0.75 \
  --pids-limit 256 \
  --security-opt no-new-privileges:true \
  --cap-drop ALL \
  --label "dev.shipshit.service=api-publishops-dev" \
  --log-driver json-file \
  --log-opt max-size=10m \
  --log-opt max-file=3 \
  "$image" >/dev/null

wait_for_health() {
  local target="$1"
  for _ in $(seq 1 36); do
    status="$(
      docker inspect \
        --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' \
        "$target"
    )"
    if [[ "$status" == "healthy" ]]; then
      return 0
    fi
    if [[ "$status" == "unhealthy" || "$status" == "exited" || "$status" == "dead" ]]; then
      docker logs --tail 160 "$target" >&2 || true
      return 1
    fi
    sleep 5
  done
  docker logs --tail 160 "$target" >&2 || true
  return 1
}

if ! wait_for_health "$candidate"; then
  docker rm -f "$candidate" >/dev/null 2>&1 || true
  exit 1
fi

docker rm -f "$previous" >/dev/null 2>&1 || true
had_previous=false
if docker inspect "$container" >/dev/null 2>&1; then
  had_previous=true
  docker stop "$container" >/dev/null
  docker rename "$container" "$previous"
fi
docker rename "$candidate" "$container"
docker update --restart unless-stopped "$container" >/dev/null

rollback() {
  echo "PublishOps cutover failed; rolling back" >&2
  docker rm -f "$container" >/dev/null 2>&1 || true
  if [[ "$had_previous" == "true" ]] && docker inspect "$previous" >/dev/null 2>&1; then
    docker rename "$previous" "$container"
    docker start "$container" >/dev/null
  fi
  docker exec shipshit-caddy caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1 || true
}

if ! docker exec shipshit-caddy caddy validate --config /etc/caddy/Caddyfile >/dev/null; then
  rollback
  exit 1
fi
if ! docker exec shipshit-caddy caddy reload --config /etc/caddy/Caddyfile >/dev/null; then
  rollback
  exit 1
fi
if ! wait_for_health "$container"; then
  rollback
  exit 1
fi

external_healthy=false
for _ in $(seq 1 30); do
  if curl --fail --silent --show-error --max-time 5 \
    --resolve "api.publishops.dev:443:127.0.0.1" \
    "https://api.publishops.dev/health" >/dev/null 2>&1
  then
    external_healthy=true
    break
  fi
  sleep 2
done
if [[ "$external_healthy" != "true" ]]; then
  rollback
  exit 1
fi

docker rm -f "$previous" >/dev/null 2>&1 || true
docker image prune -f >/dev/null 2>&1 || true

echo "PublishOps API deployed: ${image}"
