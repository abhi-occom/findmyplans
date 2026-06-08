# Sidewave Internet Plan Finder

A Vite, React, and TypeScript web app for comparing Australian NBN internet plans. The app helps users check address availability, capture lead details, and receive plan recommendations based on how they use the internet.

## Features

- Address-based plan availability lookup
- Smart recommendations for gaming, work from home, streaming, and study
- Plan filtering by state, postcode, speed, and access technology
- Sorting by price, speed, and rating
- Plan comparison table for up to four selected plans
- Promotional and original price display
- Occom-specific activation URLs with address query parameters
- English and Chinese language support
- Lead capture modal with local placeholder storage
- API-backed plans with fallback static data

## Tech Stack

- React 18
- TypeScript
- Vite
- Tailwind CSS
- Radix UI / shadcn-style components
- React Query
- React Router
- Framer Motion
- Vitest
- Playwright

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

By default, Vite runs on:

```text
http://localhost:8080
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

Run tests:

```bash
npm run test
```

Run linting:

```bash
npm run lint
```

## API Configuration

The frontend tries to load plan data from:

```text
http://localhost:5000/api/plans/all
```

You can override this with:

```bash
VITE_SCRAPE_API_URL=http://your-api-host
```

If the API is unavailable or returns no usable plans, the app falls back to static plan data in:

```text
src/data/plans.ts
```

The address autocomplete currently calls the Occom address API directly from:

```text
https://mozw053xnk.execute-api.ap-southeast-2.amazonaws.com/address-uat
```

## Project Structure

```text
src/
  api/
    plans.ts              API plan normalization and fetching
    plans.test.ts         Tests for plan normalization
  components/
    PlanCompareSection.tsx  Main comparison and filtering UI
    SmartPlanFinder.tsx     Use-case recommendation UI
    LeadCaptureModal.tsx    Lead capture form
    sidewave/               Animated hero and visual components
    ui/                     Shared Radix/shadcn-style UI components
  data/
    plans.ts              Static plans, scoring, URLs, and recommendation logic
  i18n/
    LanguageContext.tsx   Language provider and translation helper
    translations.ts       English and Chinese translation strings
  pages/
    Index.tsx             Main page
    NotFound.tsx          Catch-all route
  App.tsx                 Providers and routes
  main.tsx                React entry point
  index.css               Global styles
```

## Important Notes

- Lead capture currently stores submissions in `localStorage` as a placeholder. Replace `submitLeadForm` in `src/components/LeadCaptureModal.tsx` with a real CRM, webhook, or database integration before production use.
- Static competitor plan data is sample data and should be refreshed from a reliable backend or CMS.
- Occom activation links are generated in `src/data/plans.ts` and include address details where available.
- Some troubleshooting notes for pricing fixes are documented in:
  - `PRICING_FIX_SUMMARY.md`
  - `API_PRICING_TROUBLESHOOTING.md`
  - `FINAL_FIX_SUMMARY.md`

## Development Notes

The current app is structured as a single-page experience:

1. The hero introduces the tool.
2. Step 1 collects location/address details.
3. A lead modal unlocks personalized recommendations.
4. Step 2 lets users choose their internet use case.
5. The results table shows filtered and ranked plans.

For production readiness, review console debug logs, translation encoding, API error states, and the lead submission integration.
