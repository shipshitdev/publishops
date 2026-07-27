#!/usr/bin/env bash
set -Eeuo pipefail

readonly artifact_bucket="relaypress-production-deploy-948918267147-us-west-1"
readonly artifact_region="us-west-1"
readonly parameter_region="us-east-1"
readonly parameter_path="/shipshit/production/relaypress/"
readonly image_key="${1:-}"
readonly caddy_key="${2:-}"
readonly sha="${3:-}"

if [[ ! "$sha" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Expected a full lowercase Git SHA as the third argument" >&2
  exit 2
fi
if [[ "$image_key" != "images/relaypress-api-${sha}.tar.gz" ]]; then
  echo "Image key does not match the requested Git SHA" >&2
  exit 2
fi
if [[ "$caddy_key" != "config/Caddyfile.relaypress-${sha}" ]]; then
  echo "Caddy key does not match the requested Git SHA" >&2
  exit 2
fi

readonly image="relaypress-api:${sha}"
readonly container="relaypress-api"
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
artifact_file="$(mktemp "${artifact_directory}/relaypress-api.XXXXXX.tar.gz")"
caddy_fragment="$(mktemp "${artifact_directory}/Caddyfile.XXXXXX")"
caddy_candidate="$(mktemp /etc/caddy/Caddyfile.relaypress.XXXXXX)"
caddy_backup="$(mktemp /etc/caddy/Caddyfile.relaypress-backup.XXXXXX)"
trap 'rm -f "$temporary_environment" "$artifact_file" "$caddy_fragment" "$caddy_candidate" "$caddy_backup"' EXIT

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
  RELAYPRESS_AGENT_TOKEN
  RELAYPRESS_APPROVAL_TOKEN
  CORS_ORIGINS
  PUBLIC_WEB_URL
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

docker network inspect "$network" >/dev/null
aws s3 cp \
  "s3://${artifact_bucket}/${image_key}" \
  "$artifact_file" \
  --region "$artifact_region" \
  --only-show-errors
aws s3 cp \
  "s3://${artifact_bucket}/${caddy_key}" \
  "$caddy_fragment" \
  --region "$artifact_region" \
  --only-show-errors

gzip -t "$artifact_file"
artifact_bytes="$(stat -c '%s' "$artifact_file")"
available_bytes="$(($(df -Pk /var/lib/docker | awk 'NR == 2 { print $4 }') * 1024))"
# Docker needs room for the compressed artifact, extracted layers, and its
# content-addressed staging copy. Fail before `docker load` can fill the host.
required_bytes="$((artifact_bytes * 8 + 536870912))"
if ((available_bytes < required_bytes)); then
  echo "Insufficient disk for RelayPress image load: ${available_bytes} bytes available, ${required_bytes} required" >&2
  exit 1
fi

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
  --label "dev.shipshit.service=relaypress-api" \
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

cp -p /etc/caddy/Caddyfile "$caddy_backup"
awk '
  /^# BEGIN RELAYPRESS$/ { skipping = 1; next }
  /^# END RELAYPRESS$/ { skipping = 0; next }
  !skipping { print }
' /etc/caddy/Caddyfile >"$caddy_candidate"
printf '\n' >>"$caddy_candidate"
cat "$caddy_fragment" >>"$caddy_candidate"

docker rm -f "$previous" >/dev/null 2>&1 || true
had_previous=false
if docker inspect "$container" >/dev/null 2>&1; then
  had_previous=true
  docker stop "$container" >/dev/null
  docker rename "$container" "$previous"
fi
docker rename "$candidate" "$container"
docker update --restart unless-stopped "$container" >/dev/null

write_caddy_file() {
  local source_file="$1"
  local expected_checksum
  local mounted_checksum

  # The host file is mounted read-only into Caddy. Write through the existing
  # inode, then prove the running container sees the exact bytes.
  dd if="$source_file" of=/etc/caddy/Caddyfile conv=fsync status=none
  chmod 644 /etc/caddy/Caddyfile
  expected_checksum="$(sha256sum "$source_file" | awk '{print $1}')"
  mounted_checksum="$(
    docker exec shipshit-caddy sha256sum /etc/caddy/Caddyfile | awk '{print $1}'
  )"
  if [[ "$mounted_checksum" != "$expected_checksum" ]]; then
    echo "Caddy bind mount did not observe the in-place configuration update" >&2
    return 1
  fi
}

rollback() {
  echo "RelayPress cutover failed; rolling back" >&2
  docker rm -f "$container" >/dev/null 2>&1 || true
  if [[ "$had_previous" == "true" ]] && docker inspect "$previous" >/dev/null 2>&1; then
    docker rename "$previous" "$container"
    docker start "$container" >/dev/null
  fi
  write_caddy_file "$caddy_backup" || true
  docker exec shipshit-caddy caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1 || true
}

if ! write_caddy_file "$caddy_candidate"; then
  rollback
  exit 1
fi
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
    --resolve "api.shipshit.dev:443:127.0.0.1" \
    "https://api.shipshit.dev/health" >/dev/null 2>&1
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

# This is a shared host. Remove only RelayPress images, and retain the running
# image plus the newest prior image for an immediate manual rollback.
stale_images="$(
  docker images --filter reference='relaypress-api:*' --format '{{.Repository}}:{{.Tag}}' \
    | grep -Fxv "$image" \
    | tail -n +2
)" || true
if [[ -n "$stale_images" ]]; then
  xargs -r docker rmi >/dev/null 2>&1 <<<"$stale_images" || true
fi

echo "RelayPress API deployed: ${image}"
