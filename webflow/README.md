# What stays in Webflow

Reference copies of the code that is not part of the bundle. Editing these files changes nothing on the site: the live version sits in Webflow at the place named below. Keep the two in step when one changes.

| File | Where it lives in Webflow | Why it is not in the bundle |
|---|---|---|
| `site-head.html` | Site settings > Custom code > Head | Library tags (Lenis, GSAP and plugins), Lenis CSS, page fade (View Transitions) and Speculation Rules have to be in the head |
| `site-footer.html` | Site settings > Custom code > Footer | The two lines that load the bundle. `COMMIT` is the commit hash that is live |
| `home-head.html` | Home > Page settings > Custom code > Head | Decides before first paint whether the intro plays |
| `embeds/home-*.html` | Code embed inside the section on Home | CSS that Webflow cannot do natively. CSS stays in Webflow |
| `registered-head/line-snap.js` | Registered site script "LineSnap" 1.0.0 (head) | Sets `--line-snap` before first paint |
| `registered-head/eyebrow-type.js` | Registered site script "EyebrowType" 1.0.0 (head) | Hides eyebrows before first paint, then types them in |
| `registered-head/in-view.js` | Registered site script "InView" 3.0.0 (head) | Marks cards in view; kept next to the other two head scripts |

Registered site scripts are hosted by Webflow and can only be changed through the Webflow API (they do not show in the Designer). Webflow serves them minified; the files here are the readable sources.
