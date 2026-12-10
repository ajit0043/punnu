#!/bin/sh
set -eu

if [ -n "${POSTGRES_HOST:-}" ]; then
  python - <<'PY'
import os
import socket
import time

host = os.environ["POSTGRES_HOST"]
port = int(os.environ.get("POSTGRES_PORT", "5432"))
for _ in range(40):
    try:
        with socket.create_connection((host, port), 2):
            break
    except OSError:
        time.sleep(1)
else:
    raise SystemExit(f"Could not reach database at {host}:{port}")
PY
fi

python manage.py migrate --noinput
python manage.py seed_demo
if [ "${RESET_HUB:-0}" = "1" ]; then
  python manage.py seed_hub --force
else
  python manage.py seed_hub
fi
python manage.py collectstatic --noinput
exec gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 2 --timeout 60 --access-logfile - --error-logfile -
