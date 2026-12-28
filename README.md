# TruthLens AI

Checks images, video and audio for signs of AI generation and manipulation, **inside the visitor's browser**. Files are never uploaded.

**Live site:** https://deepfake-truthlens-ecru.vercel.app/

> A result is an automated opinion, not proof. See [what it cannot do](#known-limits).

## What it does

| Area | How it works |
| --- | --- |
| AI image detection | [Detectra v3](https://huggingface.co/Vontra/detectra-v1) (MIT) runs on the device through ONNX Runtime Web |
| Voice detection | [Voice Deepfake Guard Tiny](https://huggingface.co/Tamarillo/voice-deepfake-guard-tiny-en) (Apache-2.0). Only a high score counts |
| Content Credentials | C2PA signatures are validated with the official `@contentauth/c2pa-web` library |
| Forensics | Compression error, noise residual, 2D FFT, JPEG quality, face landmarks, spectrogram, frame timeline, SHA-256, visual hash |
| Metadata | EXIF, XMP, IPTC and PNG text, including prompts that some AI generators leave behind |
| Compare | Two images (slider, synced zoom, change map), two videos (matched frames) or two recordings |
| Investigations | Cases with evidence, notes, tags, status, priority and an activity trail |
| Reports | PDF, JSON and CSV. JSON and PDF can be sealed and checked at `/verify` |
| News | GDELT (with a Hacker News fallback) and arXiv, always linked to the source |
| Learn, model lab, dashboard | Lessons with quizzes, accuracy and stability tests on your own images, totals from your saved results |

## How a result is decided

1. Evidence in the file comes first: a failed C2PA signature, a signed AI declaration, or metadata naming an AI generator.
2. Otherwise the detectors decide. 85% or more is *potentially manipulated*, 30% or less is *no manipulation detected*, and everything else is *inconclusive*.
3. A low score never clears a video or a voice recording, and pictures under 440 pixels are always inconclusive on score alone. Testing showed the detectors are not reliable there.
4. Compression, noise and frequency maps never decide a result.

The rules live in `src/lib/forensics/verdict.ts` and are covered by tests.

## Run it

Node 20.19 or newer.

```bash
npm install
npm run dev        # http://localhost:5173, including the /api functions
npm test           # unit, API and database policy tests
npm run lint
npm run build
```

## Optional services

Everything above works without configuration. Copy `.env.example` to `.env` to add more:

| Variable | Turns on |
| --- | --- |
| `REPORT_SIGNING_SECRET` | Verification IDs on reports. Use `openssl rand -hex 32`. Changing it invalidates earlier IDs |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Accounts and cloud backup. Run `supabase/migrations` first |
| `AI_GATEWAY_API_KEY`, `COPILOT_MODEL` | AI answers for signed-in people. Billed to your Vercel account |

## Structure

```
api/                    Vercel functions: health, intel, reports, copilot
supabase/migrations/    Tables, foreign keys and row level security
src/lib/forensics/      The analysis engine
src/lib/                Storage, reports, cloud backup, comparison
src/pages/              One file per route
tests/                  Vitest: engine, API, Postgres policies (PGlite)
docs/VERIFICATION.md    What was tested, how, and what is missing
```

## Known limits

- Face swaps, lip-sync and small local edits are not detected.
- Most AI-generated video and current voice clones are not recognised.
- Detectors were checked on small samples only. See `docs/VERIFICATION.md`.

## Credits

Built by [Shreeya S](https://github.com/shreeyasriram10), with AI assistance. Sample images are credited in `public/samples/README.md`. MIT licence.
