# Artifer website scripts

All custom JavaScript of the Artifer website. The site is built in Webflow; this repo holds the scripts, Webflow holds the pages, the content and the CSS.

**Updating the website itself** (text, CMS, new pages, publishing): see [DOCUMENTATION.md](DOCUMENTATION.md).

## How it reaches the site

`npm run build` turns `src/` into two files in `dist/`. Webflow loads them through jsDelivr, pinned to one commit:

```html
<script defer src="https://cdn.jsdelivr.net/gh/PatrickHuijs/artifer-webflow@COMMIT/dist/artifer.min.js"></script>
<script type="module" src="https://cdn.jsdelivr.net/gh/PatrickHuijs/artifer-webflow@COMMIT/dist/dither-wave.min.js"></script>
```

These two lines sit in Webflow under Site settings > Custom code > Footer. Nothing changes on the site until the commit hash in those lines changes, so a push to this repo is always safe.

## Shipping a change

1. Edit or add a file in `src/`.
2. `npm install` (first time), then `npm run build`.
3. Commit and push, `dist/` included.
4. Copy the new commit hash (`git rev-parse HEAD`).
5. In Webflow: Site settings > Custom code > Footer, replace the hash in both lines, save, publish to staging.
6. Check the page on staging, then publish to the live domain.

Rolling back is step 5 with the previous hash.

## What is where

| Path | What |
|---|---|
| `src/site/` | Scripts that run on every page |
| `src/home/` | Scripts for the Home sections |
| `src/dither-wave/` | The moving dither wave (WebGL, three.js) |
| `build.mjs` | Build script; the `MODULES` list sets which files go in the bundle and in what order |
| `dist/` | Built files that Webflow loads. Never edit by hand |
| `webflow/` | Reference copies of the code that stays in Webflow, see `webflow/README.md` |
| `legacy/` | Snapshot of all code as it sat in Webflow on 14 Dec 2026, before it moved here |

## Modules

Every module starts itself and does nothing when its hooks are not on the page. Hooks are `data-` attributes set on the elements in Webflow.

| File | What it does | Main hooks |
|---|---|---|
| `site/lenis-scroll.js` | Smooth scrolling (Lenis) in step with GSAP ScrollTrigger; exposes `window.lenis` | none |
| `site/in-view.js` | Marks the card on the middle line of the screen (mobile stand-in for hover) | `.step-card_component`, `.insight-card_component`, `.number-row_component` |
| `site/text-split.js` | Masked heading reveal on scroll | `[data-split="heading"]` |
| `site/cards-stagger.js` | Cards come in one after the other | `[data-scroll-stagger]` |
| `site/fade-in.js` | Fade in on scroll | `[data-scroll-fade]` |
| `site/divider-grow.js` | Lines grow in on scroll | `[data-scroll-divider]` |
| `site/parallax-images.js` | Image parallax | `[data-img-parallax]` |
| `site/nav.js` | Mobile menu open and close | `[data-nav]` |
| `site/nav-theme.js` | Nav line at the top of the page, dark nav turning light | `.nav_component` |
| `site/nav-label-scramble.js` | Menu button label scrambles between Menu and Close | `[data-nav="toggle"]` |
| `site/footer-parallax.js` | Footer parallax, hides the nav over the footer | `[data-footer-parallax]` |
| `site/footer-copy.js` | Copy to clipboard in the footer | `[data-copy]` |
| `site/button-scramble.js` | Letter scramble on button and link hover | `[data-scramble-hover]` |
| `site/accordion.js` | Accordions | `[data-accordion]` |
| `site/logo-wall-cycle.js` | Logo rows that swap logos (Contact) | `[data-logo-wall-cycle-init]` |
| `site/pixel-reveal.js` | Pixel pattern on the team portraits | `canvas[data-pixel-reveal]` |
| `site/insight-popup.js` | Article and video pop-ups on their own URL (`/insights/[slug]`) | `[data-insight-link]`, `[data-insight-popup]`, `[data-insight-video]` |
| `site/article-scrollbar.js` | Reading progress bar in the article pop-up | `.insight-article_component` |
| `site/swiper-a11y.js` | List roles on slider slides | `.swiper-wrapper` |
| `home/loader.js` | Intro animation, once per session | `[data-loader]` |
| `home/logo-sweep.js` | Line that sweeps the hero logo bar and swaps the logos | `[data-logo-sweep]` |
| `home/services.js` | Sticky visual and Lottie animations in "What we do" | `[data-services]` |
| `home/testimonials-slider.js` | Testimonials slider | `[data-testimonials]` |
| `home/how-we-work-steps.js` | Pinned steps in "How we work" | `[data-number-rows]` |
| `home/team-slider.js` | Team slider | `[data-team]` |
| `home/team-cursor.js` | Yellow arrow square that replaces the cursor over the team slider | `[data-team="cursor"]` |
| `home/insights-grid-parallax.js` | Image drift in the insights grid | `[data-insights]` |
| `dither-wave/site.js` | Mounts the dither wave on a canvas when it comes near the screen | `canvas[data-dither-wave]` |

Each file starts with a comment that lists all of its hooks and options.

## Libraries

Loaded in Webflow (Site settings > Custom code > Head), not bundled: Lenis 1.3.28, GSAP 3.15.1 with ScrollTrigger, SplitText and ScrambleTextPlugin. The dither wave loads three.js 0.160.0 and the services section loads lottie-web 5.13.0, both from jsDelivr, only when needed.

## Rules for changes

- CSS stays in Webflow. A script sets a state (`data-...-state="open"`), the CSS in Webflow styles it.
- Hook on `data-` attributes, never on classes that exist for styling.
- A module must do nothing when its elements are missing, wait for the DOM, and check that a library exists before using it.
- Respect `prefers-reduced-motion`.
- Animation is GSAP. No Webflow Interactions.
- Canvas and WebGL effects mount when they come near the screen, never all at page load.
- Add a new file to `MODULES` in `build.mjs`.
