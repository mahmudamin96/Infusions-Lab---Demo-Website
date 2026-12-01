# Infusions Lab — website

Static site (HTML + CSS + vanilla JS, no build step). Light mode follows the V1 design, dark mode the V2 terminal design.

## Run locally
```
python -m http.server 5173 --directory site
```
Then open http://localhost:5173

## Structure
- `index.html` — all sections, semantic markup, schema.org data, logo as inline SVG symbols
- `assets/css/styles.css` — design tokens per theme (`:root[data-theme="light|dark"]`), components, motion, responsive rules
- `assets/js/main.js` — theme toggle (with circular View Transition), scroll reveals, counters, carousels, hero tab autoplay, ASCII brand mark, isometric program art, terminal typing, Program Finder dialog, parallax

## Libraries (loaded from jsDelivr, pinned versions)
- **three.js 0.160** (`assets/js/fx.js`): 3D extruded brand mark rendered as live ASCII in the dark hero; red glass lenses in the Industries cards (light). Static Figma image / ASCII fall back if WebGL is unavailable.
- **Motion 11.11** (motion.dev, the vanilla build of Framer Motion): spring scroll reveals, hero entrance, scroll-linked hero/heading/testimonial motion.
- **webgl-fluid 0.4.0**: brand-red ink fluid behind the AI Readiness panel, driven by the cursor.
- **Custom cursor** (vanilla): dot + trailing ring with contextual labels (Drag, Read, Explore, Play). Fine pointers only.

Framer Motion itself is React-only; if the site moves to React/Next.js, the same animations port 1:1 to `motion/react`.

## Theme
First visit follows the device setting (`prefers-color-scheme`); the toggle saves the choice in `localStorage` (`il-theme`).

## Motion
All animation respects `prefers-reduced-motion` (reveals show instantly, marquee and flicker stop).

## Before launch
- Replace placeholder photos (`.ph`, `.portrait`, `.hero-photo`) with real images
- Replace sample names, quotes, client types and figures with approved real ones
- Wire the enquiry form, newsletter and "Book a call" to the CRM / calendar (currently front-end only)
- Confirm phone, WhatsApp, LinkedIn and address
