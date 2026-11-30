> **Word Castle now lives at [learningfolk.com/reading/word-castle](https://learningfolk.com/reading/word-castle/)**, part of Learning Folk. This repository is still its source. To publish a change: build with `npm run build --workspace=packages/core && npm run build --workspace=apps/spelling -- --base=/reading/word-castle/`, then copy `apps/spelling/dist/` into the learningfolk repository's `reading/word-castle/`. GitHub Pages here serves only the page that brings families' progress across (`forwarding/`).

# Word Castle

A child-friendly, offline-first spelling app built on a reusable spaced-retrieval learning engine (`@word-castle/core`).

- **Fry Instant Words** (999 distinct words) sorted by phonics stage to match the Learning Folk reading path: stage 2 first words, 3 blends and digraphs, 4 vowel patterns, 5 longer words. Heart words (irregular spellings) are marked and placed where children meet them. See `apps/spelling/scripts/fry-stage/`.
- **Simple stone wall:** each word is one stone, colored by how well it is known. No badges or streaks.
- **Parent's Voice First:** Record words, sentences, and slow pronunciations in your own voice, with automatic fallback to device text-to-speech.
- **Castle Theme:** Every word is a stone that grows from Plan → Quarried → Chiseled → Laid → Mortared → Polished → Crowned. Nothing ever crumbles or breaks.
- **100% On-Device:** No accounts, no tracking, no network calls after install. See [PRIVACY.md](./PRIVACY.md).

## Installing on Your Device (PWA)

### Desktop (Chrome / Edge)
1. Open the hosted URL (or local preview).
2. Click the **Install app** icon in the address bar (or open `⋮` → **Cast, save, and share** → **Install Word Castle**).
3. Pin the installed app to your desktop or taskbar.

### iPad / iPhone (Safari)
1. Open the URL in Safari.
2. Tap the **Share** button → **Add to Home Screen**.

Once installed, the app works completely offline.

## Development

```bash
npm install
npm run dev           # Start Word Castle dev server
npm run test          # Run all unit tests
npm run lint          # Lint TypeScript sources
npm run build         # Production build
npm run validate:pack # Validate the Fry word pack
```

## Manual Test Script

1. **Fresh Install & Onboarding:** Open the app in a clean browser profile. Enter a child's name, review the voice explainer, complete or skip the placement check, and verify the Home screen appears with the castle preview.
2. **First Session & Resume Mid-Session:** Start "Build the castle", complete 2–3 words, then close the browser tab. Reopen the app and verify it resumes at the exact trial in the queue.
3. **Dictation & Correction:** In a dictation trial, test "Hear it again", "Hear the sentence again", and "Say it slowly". Submit a misspelled word and verify the calm blue Look-Say-Cover-Write-Check flow runs and the word is re-asked later in the session.
4. **Recording Studio & Playback:** Open Parent Area (gear icon, solve the arithmetic gate), open Recording Studio, allow microphone access, record a word, play it back, and keep it. Start a session and verify your recorded voice plays instead of TTS.
5. **Export / Import Round-Trip:** In Parent Area → Settings, click **Export everything** to download a `.zip`. Reset progress, then **Import** the `.zip` and verify both progress and voice recordings are restored.
6. **Offline Test:** After loading the app once, open DevTools → Network → Offline (or turn off Wi-Fi) and reload. Verify the app loads and plays a full session.
