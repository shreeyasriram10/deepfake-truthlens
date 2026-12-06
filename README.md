# Deepfake TruthLens

A front-end prototype for a deepfake-detection product: upload flow, analysis report and API docs page, built with React, TypeScript and Three.js.

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r185-000000?style=flat-square&logo=threedotjs&logoColor=white)

**Live demo:** https://deepfake-truthlens-ecru.vercel.app/

> **Prototype status:** there is no detection model in this repository. Uploads are not sent anywhere or analysed. The progress bar is animated with timers, and the verdict, charts, heatmaps and case-study numbers are hard-coded demo data. Treat this as a UI/UX concept for a detection service, not a working detector.

## Overview

AI-generated images, cloned voices and face-swapped videos are now cheap to produce and hard to spot by eye. TruthLens explores what a consumer- or newsroom-facing verification tool could look like: drop in a file, watch it get "analysed", then read an explainable report covering visual artefacts, voice signals and a frame timeline.

The project focuses on the front end: page structure, data visualisation, motion and 3D. It's designed so a real inference backend could be connected later.

## What's implemented

| Area | Status |
| --- | --- |
| Landing page with hero, feature grid, stats, case studies, 3D showcase and CTA | Implemented (static content) |
| Upload demo: media-type selector (image / video / audio / document), drag-and-drop or file picker | Implemented. Reads the file name only; the file is not processed |
| Upload + "processing" progress | Simulated with `setInterval` and random increments |
| Verdict and report page (`/results`): verdict card, Chart.js charts, visual-analysis heatmap, timeline, voice spectrogram, AI insights | UI implemented, populated with hard-coded / randomly generated demo values |
| API page (`/api`): sample `curl` request and JSON response | Documentation mock-up. The `api.truthlens.ai` endpoint shown does not exist |
| About page | Static content |
| 3D scenes (globe, neural "brain", holographic face, particle field) | Implemented with React Three Fiber + drei |
| Smooth scrolling, custom cursor, scroll progress, tilt cards | Implemented (Lenis, Framer Motion, GSAP) |

## How it works

```mermaid
flowchart LR
    U[User] --> L[Landing page]
    L --> D[AnalysisDemo upload widget]
    D -->|"timers simulate upload/processing"| V[Mock verdict]
    V --> R["/results report page"]
    R --> C[Chart.js and canvas visuals]
    L --> A["/api docs mock-up"]
    L --> B["/about"]
```

Routing uses `react-router-dom` with lazily loaded pages (`/results`, `/api`, `/about`) wrapped in a shared `Layout` (navbar, footer, smooth scroll). Static copy and demo figures live in `src/lib/data.ts`. Vite splits Three.js, Chart.js, Framer Motion and the router into separate chunks (`vite.config.ts`).

## Tech stack

| Layer | Tools |
| --- | --- |
| Framework | React 18, TypeScript, Vite 5 |
| Styling / UI | Tailwind CSS, shadcn/ui (Radix primitives), lucide-react |
| Motion | Framer Motion, GSAP, Lenis |
| 3D | Three.js, @react-three/fiber, @react-three/drei |
| Charts | Chart.js + react-chartjs-2 |
| Routing | react-router-dom 7 |
| Tooling | ESLint (typescript-eslint), PostCSS |

## Getting started

Prerequisites: Node.js 18+ and npm.

```bash
git clone https://github.com/shreeyasriram10/deepfake-truthlens.git
cd deepfake-truthlens
npm install
npm run dev        # http://localhost:5173
```

Other scripts from `package.json`:

```bash
npm run build      # type-check (tsc -b) and production build to dist/
npm run preview    # serve the production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

No environment variables are needed.

## Project structure

```
src/
├── App.tsx               # routes
├── components/
│   ├── common/           # Aurora, Counter, GlowButton, TiltCard, cursor, scroll helpers
│   ├── layout/           # Navbar, Footer, Layout, SmoothScroll
│   ├── results/          # VerdictCard, ResultsCharts, VisualAnalysis, TimelineAnalysis, VoiceAnalysis, AIInsights
│   ├── sections/         # Hero, Features, Stats, AnalysisDemo, CaseStudies, ThreeDShowcase, CTASection
│   ├── three/            # HeroGlobe, NeuralBrain3D, HoloFace3D, ParticleField3D
│   └── ui/               # shadcn/ui primitives
├── hooks/use-toast.ts
├── lib/                  # data.ts (demo content), utils.ts
└── pages/                # LandingPage, ResultsPage, ApiPage, AboutPage
```

## Roadmap

- Connect a real detection backend (for example, a Python/FastAPI service running an open-source image-forensics or face-swap classifier) and send the uploaded file to it
- Replace demo statistics and case-study figures with real evaluation results, or label them clearly as illustrative
- Generate the report page from the actual API response
- Code-split the Three.js scenes further; the `three` chunk is about 1 MB minified
- Remove unused dependencies (e.g. `@supabase/supabase-js` is installed but never imported)

## Author

Built by [Shreeya S](https://github.com/shreeyasriram10). The project was scaffolded from a Bolt.new Vite + shadcn template (see `.bolt/`).

## License

License: not yet specified.
