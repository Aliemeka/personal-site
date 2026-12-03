---
layout: ../../layouts/Project.astro
title: "Spit.sh"
description: "An open-source URL shortener with custom slugs, projects, tags and UTM parameters, and click analytics: every redirect is recorded with location, device, browser, OS, referrer and campaign data."
summary: "URL shortener with analytics"
category: "Apps"
image:
  url: "https://res.cloudinary.com/emekadinary/image/upload/q_60/v1796298854/Projects%20Screenshot/spit-sh-homepage_zrvdx0.webp"
  alt: "Spit.sh homepage"
pubDate: "2023-01-01"
author: "Emeka Allison"
rss: true
tags: ["Next.js", "FastAPI", "TypeScript", "Python", "PostgreSQL", "Open Source"]
---

# Spit.sh - Short Links, Real Analytics

Spit.sh is an open-source URL shortener with click analytics. Anyone can shorten a link from the homepage without an account. Signed-in users organise links into projects, tag them, attach UTM parameters, and see exactly who clicked: where they were, what device and browser they used, where they came from, and which campaign sent them.

It's live at [spit.sh](https://spit.sh) and the code is on [GitHub](https://github.com/Aliemeka/spit.sh) under the AGPL-3.0 licence.

## Features

- **Short links with custom slugs.** Shorten any URL with a generated slug or your own (`spit.sh/launch`). No account needed from the homepage.
- **Projects.** Links live in projects (workspaces) with owner and member roles, so a team can share links and their analytics.
- **Tags and UTM parameters.** Tag links to filter them, and attach `utm_source`, `utm_medium`, `utm_campaign`, `utm_term` and `utm_content` to every link.
- **Click analytics.** Every redirect is recorded with country, city, device, browser, operating system, referrer and UTM values, and shown on per-project dashboards.
- **Link previews.** The create-link modal shows the destination's Open Graph title, image and description before you save.
- **Plans.** Free and Pro tiers with monthly quotas on links created and clicks tracked, billed in USD or NGN.

![The Spit.sh dashboard listing a project's short links](https://res.cloudinary.com/emekadinary/image/upload/q_69/v1796298994/Projects%20Screenshot/spit-sh-dashboard_xdqiob.webp)

## Architecture

Spit.sh is a monorepo with two apps:

- **`frontend/`**: Next.js 16 with React 19 and TypeScript, styled with Tailwind CSS and shadcn/ui. Server state goes through TanStack Query, forms use Formik and Yup, charts use Recharts, and authentication is handled by Better Auth.
- **`be/`**: a FastAPI service on Python 3.12, using SQLModel on SQLAlchemy 2 with async sessions (`asyncpg`), Alembic for migrations, `slowapi` for rate limiting, MaxMind GeoLite2 (`geoip2`) for IP geolocation and `user-agents` for parsing browsers and operating systems. It runs on PostgreSQL in production and SQLite locally.

The backend follows a strict layered structure:

| Layer | Responsibility |
|---|---|
| `routers/` | Route definitions and HTTP concerns only |
| `services/` | Business logic and heavier compute, like geo lookups |
| `crud/` | Raw database reads and writes |
| `schemas/` | Pydantic v2 request and response models |
| `config/` | Every environment variable, loaded through `pydantic-settings` |

In Docker, the backend container runs `alembic upgrade head` before starting Uvicorn, so the schema is always migrated before the API takes traffic.

## How a Redirect Works

The redirect itself happens at the edge of the Next.js app, while the API resolves the link and records the click:

1. A visitor opens `spit.sh/<slug>`. The Next.js middleware runs first. App routes like `/dashboard`, `/signin` and `/api` are passed through (dashboard routes check the session); anything else is treated as a slug.
2. The middleware calls `GET /api/v1/links/{slug}` on the FastAPI service, forwarding the visitor's `x-forwarded-for`, `x-real-ip` and `user-agent` headers so the click is attributed to the visitor rather than the server. It retries up to three times if the API returns a 5xx.
3. The API looks up the slug. If it doesn't exist, it returns a 404 and the middleware lets Next.js render its not-found page.
4. If it exists, the API schedules click recording as a background task and immediately returns the destination URL.
5. The middleware responds with `NextResponse.redirect`, sending the visitor on their way.

Because the click is recorded after the response is sent, analytics never add latency to a redirect.

## Recording a Click

Click recording runs as a FastAPI `BackgroundTask`:

- **Client IP** comes from the first entry of `x-forwarded-for`, falling back to `x-real-ip` and then the socket address.
- **Location**: the MaxMind GeoLite2 City lookup is a blocking call, so it runs in a thread executor (`run_in_executor`) to keep the async event loop free. It yields the country, country code and city, falling back to `"unknown"` if the IP can't be resolved.
- **Device** is classified from the user agent as `tablet`, `mobile` or `desktop`. **Browser** and **OS** families come from `user-agents`.
- **Referrer** is reduced to its hostname, or `(direct)` when there isn't one.
- **UTM values** are copied from the link itself, so every click carries its campaign attribution.
- Before inserting, a quota check confirms the project hasn't used up its monthly tracked events.

## Data Model

The core tables are `link`, `click`, `project`, `projectusers` and `linktag`:

- **`link`** holds the destination, a unique `slug`, the five UTM fields and the owning project.
- **`linktag`** stores tags with a composite primary key of `(link_id, tag)`.
- **`click`** stores one row per redirect, with composite indexes on `(link_id, created_at)`, `(country_code, created_at)`, `(device, created_at)` and `(referer, created_at)`. Every analytics query is a time-bounded group-by, so each index pairs a dimension with the timestamp.
- **`projectusers`** joins users to projects with an `Owner` or `Member` role.

## Analytics

![Spit.sh analytics for a project: clicks over time with breakdowns by location, device and referrer](https://res.cloudinary.com/emekadinary/image/upload/q_61/v1796298824/Projects%20Screenshot/spit-sh-analytics_cgtunt.webp)

The dashboard reads from a single endpoint, `GET /api/v1/analytics/{project_slug}`, shaped by query parameters:

- **`groupBy`** chooses the view: total `count`, a `timeseries`, `top_links`, or a breakdown by `countries`, `cities`, `devices`, `browsers`, `os`, `referers`, `utm_sources`, `utm_mediums` or `utm_campaigns`.
- **`interval`** sets the window: the last 24 hours in hourly buckets, or 7, 30 or 90 days (or all time) in daily buckets.
- **Filters** narrow any view by link, country, city, device, browser, OS, referrer or UTM source, medium and campaign.

Requests are authenticated with a JWT and checked against project membership, so you only ever see analytics for projects you belong to.

## Slugs

Generated slugs are seven characters drawn from `[A-Za-z0-9]`, giving 62⁷ (about 3.5 trillion) combinations. Uniqueness is enforced by a database constraint: a collision raises an integrity error that the API turns into a `409 Conflict`. Slugs that would shadow app routes (`dashboard`, `signin`, `api/`, `pricing` and others) are reserved, and the list mirrors the paths the Next.js middleware handles.

## Authentication

Better Auth runs inside the Next.js app and supports Google, GitHub and email one-time codes, delivered through Resend. It issues a signed JWT, and the FastAPI service verifies it against Better Auth's JWKS endpoint, so the two apps share identity without sharing a session store.

## Rate Limits, Plans and Billing

- **Rate limits** are applied per route with `slowapi`: 5 link creations, 30 link lookups and 60 analytics queries per minute.
- **Entitlements** are enforced in the service layer. Each plan sets limits on links created, clicks tracked and seats per billing period. Creating a link past the limit returns `402 Payment Required`, while clicks past the limit are skipped rather than failing the redirect.
- **Periods**: Free plans reset each calendar month; paid plans follow the subscription's billing period.
- **Billing** runs through a payment provider's checkout, customer portal and webhooks. Webhook events are stored in their own table so a replayed event is never applied twice.

## What's Next

On the roadmap: custom domains, QR codes, dynamic links that route by device or country, and Pages, a link-in-bio page for each project.

## Visit Spit.sh

Try it at [spit.sh](https://spit.sh) or read the source on [GitHub](https://github.com/Aliemeka/spit.sh). Issues and pull requests are welcome.
