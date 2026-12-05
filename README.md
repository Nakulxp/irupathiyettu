# Irupathiyettu (28) · Monsoon Banana Leaf Edition

A modern, tactile web edition of **28 (Irupathiyettu)** — the classic Kerala four-player household trick-taking card game — built around the **v0.8 Household Specification** (`docs/SPEC-v0.8.md`).

## Highlights
- **Authoritative v0.8 Household Engine (`src/engine`)**:
  - 32-card deck (`J=3, 9=2, A=1, 10=1, K/Q/8/7=0` — 28 points total).
  - First-recipient 4-Jack automatic redeal check.
  - Two-stage auction (`14, 15, 20, 24, 28 · Full Throttle`) with private Stage 2 trump-chooser handover.
  - Hidden *Thuru* (trump) reserve, chooser lead restrictions, mid-trick reveal cuts (`trumpActiveAtPlay`), and strict per-seat private snapshots.
  - 4-round match scoring (`+1/-2`, `+2/-3`, `+3/-4`) with automatic Round 5 sudden-death tiebreaker.
- **Kerala Card Craft & 3D Tabletop (`src/components`)**:
  - Custom SVG **Kathakali Pacha** King (with brass *Nilavilakku*), **Kathakali Minukku** Queen, **Nettipattam** 3-point Boss Jack, and minimalist **Chundan Vallam** snake-boat card backs.
  - 4-direction 3D card-throw flight trajectories, ground shadows, hover 3D tilt, drag/tap-to-throw, and synthesized WebAudio effects.
- **Solo vs Smart Bots + 4-Player Private Online Rooms**.

## Development

```bash
npm install
npm test        # Runs Vitest suite across all v0.8 worked examples & acceptance cases
npm run dev     # Starts local dev server on http://localhost:3000
```
