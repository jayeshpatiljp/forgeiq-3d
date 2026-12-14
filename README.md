# ForgeIQ 3D

Cinematic, scroll-driven industrial experience for ForgeIQ, built with Vite, Three.js, GSAP ScrollTrigger and Lenis.

## Development
```bash
npm install
npm run dev
npm run build
npm run preview
```

## Architecture
- Semantic HTML retains the existing ForgeIQ service descriptions, method, offer scope, and commercial disclaimers.
- Procedural Three.js geometry builds the laser-cut FORGEIQ wordmark, cutting bed, six capability parts, illustrative nesting, method gates, programme slab, gear, bracket and particle field.
- GSAP ScrollTrigger and Lenis coordinate one continuous camera journey.
- `src/config/site.config.js` is the single contact configuration.
- Contact form is intentionally demo-only: native validation, no network request and no storage.

## Performance and accessibility
Adaptive pixel ratio, reduced-motion support, no-WebGL fallback, semantic navigation, and keyboard-operable native form controls are included. Geometry and effects are generated procedurally; no model downloads are required.

## Contact
The email and phone are placeholders in `src/config/site.config.js`. Do not publish them as real contact details.
