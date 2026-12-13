# Eknoor Wadhwa

The portfolio at [eknoorwadhwa.com](https://eknoorwadhwa.com/) uses static HTML, CSS, and JavaScript. GitHub Pages serves the repository root. No package install or build step is needed.

## Preview

Run `python3 -m http.server 3000` from this folder and open [localhost:3000](http://localhost:3000/).

## Finding things

- `index.html` contains the introduction, nine projects, lab, biography, work history, contribution player, topic search, and contact form.
- `projects/` holds the full case studies. The nine short HTML files at the root forward older links to the canonical pages. Keep `sitemap.xml` in sync with canonical paths.
- `style.css` defines colors, typography, layouts, focus states, and motion. The Latin fonts and their licenses are in `fonts/`.
- `theme-init.js` restores preferences before paint. `script.js` handles navigation, gallery and index views, search, video, and contact actions.
- `geometry.js` renders the spiral disk and 3D star fields. Drag or use arrow keys to rotate. Enter cycles between galaxy, knot, and wave. Automatic rotation stops offscreen and respects the pause button and reduced motion.
- `lab.js` runs the five local simulations, technology graph, chronology, terminal, and recruiter overview. The graph reads technology lists from the homepage.
- `map.js` ranks topics using the JSON search index in `index.html`. When editing a project, update the homepage summary, case study, and matching search entry together.

## Integrations

- The form posts to FormSubmit and returns to `https://eknoorwadhwa.com/thank-you.html`. Delivery depends on the recipient having activated the FormSubmit inbox. Use a mocked request when testing locally to avoid sending live email.
- The interactive GitHub record loads from `eknoor-project-dial.vercel.app`. Its host script, `activity-host.js`, validates the sending window and origin. The embed accepts automatic resizing and motion preferences from the production domains. Local previews may scroll inside the frame.
- The AirTouch video, poster, English captions, résumé PDF, and Haven certificate are served locally. The live project demos are external sites.
- Keep `CNAME`, the policy pages, and the content security policies in sync with hosting and integration changes.

## Before release

Check the gallery and index with keyboard and touch, open search with Ctrl or Cmd + K, and run each simulation. Check light and dark mode, reduced motion, narrow screens, the nine case studies, and legacy redirects. Verify the co-op dates, contact information, project status, and current PDF before publishing.
