# 0003. Thin Django Ninja backend on PostgreSQL

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-03

## Context and problem

The server stores and synchronizes; product logic lives on the phone.

## Considered options

1. Django 5 with Django Ninja
2. Django REST Framework
3. FastAPI

## Decision

Option 1: Django 5 with Django Ninja.

## Consequences

- Good: Typed endpoints, an OpenAPI schema to generate the client from, Django admin for content.
- Bad: Logic needed by the future web panel will have to be shared deliberately.
