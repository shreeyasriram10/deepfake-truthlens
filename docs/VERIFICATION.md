# Feature verification matrix

28 December 2026, branch `upgrade/real-analysis`.

**How each feature was tested**
- **U**: automated unit, API or database test (`npm test`)
- **B**: scripted browser test of the running app
- **L**: used on the deployed Vercel preview with real downloads and real media

**Classes:** Working = fully working and tested. Config = implemented but awaiting configuration. Partial = partially implemented. None = not implemented.

| # | Feature | Class | Frontend | Backend | AI or API | Test result | Missing variables | Remaining limits |
|---|---|---|---|---|---|---|---|---|
| 1 | Upload validation (byte signatures, size, pixels, duration) | Working | `/analyze` | Not needed | None | U, B pass | None | HEIC must be converted first |
| 2 | AI-generated image detection | Working | `/analyze`, `/results/:id` | In browser | Detectra v3 | L: 43 of 54 AI images caught, 0 of 34 camera photos flagged | None | Small sample. Misses some generators, old portraits touched up with AI, and pictures under 440 px |
| 3 | Face landmarks | Working | Evidence viewer | In browser | MediaPipe | L pass | None | Needs WebGL. Very small faces are missed |
| 4 | Face-swap detection | None | Stated as unavailable | None | Tested model removed | L: real faces 12 to 74%, AI faces 24 to 68% | None | Needs a better model |
| 5 | Compression, noise, frequency, JPEG quality | Working | Evidence viewer | In browser | None | U, B, L pass | None | Shows where to look, never decides |
| 6 | Metadata inspector | Working | Result page | In browser | exifr | U, B, L pass | None | Images only |
| 7 | C2PA Content Credentials | Working | `/provenance`, result page | In browser | c2pa-web | U, B pass with official signed, tampered and unsigned files | None | No public trust list yet, so genuine signers show as "not confirmed". No WebM or Ogg |
| 8 | Video frames, timeline, outliers | Working | Result page | In browser | None | B, L pass | None | Up to 24 frames |
| 9 | AI-generated video detection | Partial | Result page | In browser | Detectra v3 on 8 frames | L: two Sora clips scored 5% and 16%. Both now give inconclusive instead of being cleared | None | A low score is reported as inconclusive |
| 10 | Lip-sync and audio-video sync | None | Stated as unavailable | None | None | Not applicable | None | Needs a model |
| 11 | Waveform, spectrogram, segments | Working | Result page | In browser | None | U, B pass. Found a planted 2 s splice at the right time | None | Music and scene changes also stand out |
| 12 | Synthetic voice detection | Partial | Result page | In browser | Voice Deepfake Guard Tiny | L: caught 2 older synthesizers, 0 of 10 real voices flagged, missed ElevenLabs v3 and Kokoro | None | English only. A low score is reported as inconclusive |
| 13 | Live camera or stream analysis | None | None | None | None | Not applicable | None | |
| 14 | Trust Score with visible sum | Working | Result page | In browser | Uses 2, 7, 12 | U, B pass | None | Not a probability |
| 15 | Multi-model consensus | Partial | Result page | In browser | One model per media type | U pass | None | Needs a second reliable image model |
| 16 | Compare images | Working | `/compare` | In browser | None | U, B pass. Found the planted edit | None | Differently cropped copies cannot be aligned |
| 17 | Compare videos and audio | Working | `/compare` | In browser | None | B pass | None | Matched by time only |
| 18 | Duplicate and look-alike finder | Working | Analyze, result page | In browser | None | U, B pass | None | Images only for look-alikes |
| 19 | Batch analysis and retry | Working | `/analyze` | In browser | None | B, L pass | None | 20 files at a time, tab must stay open |
| 20 | Results history, search, filter, sort, pages, CSV | Working | `/results` | IndexedDB | None | B pass | None | Private to one browser without an account |
| 21 | Investigations | Working | `/investigations` | IndexedDB | None | B pass | None | Single user |
| 22 | Teams, roles, shared cases | None | None | None | None | Not applicable | None | |
| 23 | Dashboard | Working | `/dashboard` | IndexedDB | None | B pass, totals match the list | None | No custom widgets |
| 24 | PDF, JSON and CSV reports | Working | Result and case pages | In browser | None | U, B pass, PDF pages inspected | None | PDF text is Latin-1 only |
| 25 | Report seals and verification portal | Config | `/verify` | `/api/reports` | None | U, B pass, including a forged report. Not live yet | `REPORT_SIGNING_SECRET` | Confirms origin and integrity, not correctness |
| 26 | Shareable report links | None | None | None | None | Not applicable | None | Send the PDF or JSON file |
| 27 | Built-in answers about a result | Working | Result page, `/copilot` | In browser | Fixed rules, labelled as such | B pass | None | Understands a set of topics only |
| 28 | AI copilot | Config | Same panel | `/api/copilot` | Vercel AI Gateway | U, B pass with a stand-in provider. Never run against the real one | `AI_GATEWAY_API_KEY` and both Supabase variables | Costs money per use |
| 29 | News and research feed | Working | `/intel` | `/api/intel` | GDELT, Hacker News, arXiv | U, B, L pass. GDELT was unreachable, so the fallback was used | None | Not checked by TruthLens. Publisher country only appears with GDELT |
| 30 | Threat map and severity ratings | None | Fake map removed | None | None | Not applicable | None | Needs a verified incident source |
| 31 | Accounts: sign up, in, out, reset | Config | `/account` | Supabase Auth | Supabase | B pass with a stand-in server | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | No profile picture or roles |
| 32 | Cloud backup | Config | `/account` | Supabase tables | Supabase | U (real Postgres policies), B pass with a stand-in server | Same as 31 | Manual. Findings only, no media |
| 33 | Admin centre | None | None | None | None | Not applicable | None | `/status` shows configuration only |
| 34 | Hosted detection API, API keys, webhooks | None | `/api` says so | None | None | Not applicable | None | Needs GPU hosting |
| 35 | API page with live requests | Working | `/api` | 3 public endpoints | None | U, L pass | None | |
| 36 | Notifications | Working | Bell menu | IndexedDB | None | B pass | None | In-app only, no email |
| 37 | Search and command palette | Working | Ctrl or Cmd + K | IndexedDB | None | B pass | None | |
| 38 | Learning centre and quizzes | Working | `/learn` | IndexedDB | None | U, B pass | None | 7 lessons, no certificates |
| 39 | Model lab: accuracy and stability | Working | `/lab` | In browser | Detectra v3 | U, L pass | None | Images only |
| 40 | Browser extension | None | None | None | None | Not applicable | None | |
| 41 | Privacy controls: consent, retention, export, delete | Working | `/account` | IndexedDB | None | B pass. Automatic deletion L pass | None | |
| 42 | Security headers and rate limits | Working | All pages | `vercel.json`, `api/` | None | U, L pass | None | Limits are per server instance |
| 43 | Works without WebGL, direct links, 404 page | Working | All pages | `vercel.json` | None | B, L pass | None | |
| 44 | Mobile, tablet and desktop layout | Working | All pages | None | None | B: 22 routes at 3 widths, no overflow | None | Not tested on a physical phone |
| 45 | Light theme with checked contrast | Working | Every page | Not needed | Not needed | B pass, plus an axe-core WCAG 2.1 AA check on every route | None | Light only. There is no dark theme |

## Detectors tested and rejected

| Model | Why |
|---|---|
| `onnx-community/CommunityForensics-DeepfakeDet-ViT-ONNX` | Converted from faulty weights. It returns two outputs where the real model has one |
| `buildborderless/CommunityForensics-DeepfakeDet-ViT` | Sound, but caught 31 of 54 AI images where Detectra caught 43 |
| `onnx-community/Deep-Fake-Detector-v2-Model-ONNX` | Could not tell real portraits from AI faces |

The image set was 54 files from Wikimedia Commons categories for AI-generated images and 34 from "Taken with" camera categories, scored at 85%. The labels are Commons contributors' own.
