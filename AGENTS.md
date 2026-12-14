# Instructions for AI assistants

This repo holds the custom JavaScript of the Artifer website, which is built in Webflow. Read `README.md` first.

- Work in `src/` only. `dist/` is build output: run `npm run build` after every change and commit `dist/` with it.
- A change is not live after a push. Someone has to replace the commit hash in Webflow (Site settings > Custom code > Footer, two lines) and publish. Say so at the end of your work and give the new hash.
- You cannot change Webflow from here. When a change needs new markup, a new `data-` attribute, a class or CSS, list exactly what has to be added in Webflow and where.
- Do not put CSS in JavaScript beyond what a script has to compute (positions, sizes, transforms). Styling belongs in Webflow.
- Keep each feature in its own file, start it the way the existing modules do (wait for the DOM, return when the hook is missing, check `window.gsap` before using it), and add new files to `MODULES` in `build.mjs`.
- Keep the order in `MODULES` unless there is a reason to change it: `site/lenis-scroll` creates `window.lenis`, and `home/loader` and `home/logo-sweep` rely on it and run last.
- Do not change library versions here; they are loaded in Webflow.
- `webflow/` and `legacy/` are reference copies. Editing them changes nothing on the site.
- Test on the staging site (`https://artifer-staging.webflow.io`), with `?loader` to force the intro on Home and `?noloader` to skip it.
