FROM ghcr.io/astral-sh/uv:0.13.10 AS uv

FROM python:3.13-slim AS build
COPY --from=uv /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev
COPY config config
COPY apps apps
COPY manage.py ./
# Collecting files needs no secrets, so it runs with the development settings and only writes files.
RUN DJANGO_SETTINGS_MODULE=config.settings.dev .venv/bin/python manage.py collectstatic --noinput

FROM python:3.13-slim
RUN useradd --system --uid 10001 --no-create-home app
WORKDIR /app
COPY --from=build --chown=root:root /app /app
ENV PATH=/app/.venv/bin:$PATH PYTHONUNBUFFERED=1 DJANGO_SETTINGS_MODULE=config.settings.production
USER app
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s \
  CMD ["python", "-c", "import urllib.request as r; r.urlopen(r.Request('http://127.0.0.1:8000/api/v1/health', headers={'Host': __import__('os').environ['ALLOWED_HOSTS'].split(',')[0]}))"]
CMD ["gunicorn", "config.wsgi", "--bind=0.0.0.0:8000", "--no-control-socket", "--workers=2", "--threads=4", "--worker-tmp-dir=/dev/shm", "--max-requests=2000", "--max-requests-jitter=200"]
