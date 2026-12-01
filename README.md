# CDO Academy

Online learning platform for the **Cyber Defense Operations** courses:

- 5-Day Program in Cybersecurity: Cyber Defense Operations
- Executive Certificate in Cybersecurity (3 days)

Live site: https://chakir-m.github.io/cdo-academy/

## Status

Phase 2: clickable prototype with demo data. There are no real accounts yet, and nothing is saved on a server.
Interface in English (default) and French.

## Architecture (free)

- **GitHub Pages** hosts the static app (React + Vite + Tailwind).
- **Firebase Spark plan** (phase 4): Authentication and Firestore only.
- Answer keys, the question bank and participant data are **never** stored in this public repository.
  They will live in Firestore, behind security rules that only the professor can read.

## Run locally

```bash
npm ci
npm run dev
```

## Files for activities

Downloadable lab files are in `public/files/<activity-id>/` and are linked from the activity pages.
