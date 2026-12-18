# Eknoor Wadhwa

The portfolio at [eknoorwadhwa.com](https://eknoorwadhwa.com/) uses static HTML, CSS, and JavaScript. GitHub Pages serves the repository root. No package install or build step is needed.

## Preview

Run `python3 -m http.server 3000` from this folder and open [localhost:3000](http://localhost:3000/).

## Finding things

- `index.html` contains the introduction, ten projects, lab, biography, work history, contribution player, topic search, and contact form.
- `projects/` holds the full case studies. The ten short HTML files at the root forward older links to the canonical pages. Keep `sitemap.xml` in sync with canonical paths.
- `style.css` defines colors, typography, layouts, focus states, and motion. The Latin fonts and their licenses are in `fonts/`.
- `theme-init.js` restores preferences before paint. `script.js` handles navigation, gallery and index views, search, video, and contact actions.
- `geometry.js` renders the spiral disk and 3D star fields in the engineering lab. Drag or use arrow keys to rotate. Enter cycles between galaxy, knot, and wave. Automatic rotation stops offscreen and respects the pause button and reduced motion.
- `lab.js` runs the five local simulations, technology graph, chronology, terminal, and recruiter overview. The graph reads technology lists from the homepage.
- `map.js` ranks topics using the JSON search index in `index.html`. When editing a project, update the homepage summary, case study, and matching search entry together.

## The desktop computer

The opening scene is an original Three.js model built from geometry, lights, decals and a live canvas texture. The computer and hardware lab share the existing local Three.js bundle.

- Drag the computer or focus it and use the arrow keys. Home resets the view. Tap the cat to see its reaction.
- Select **Projects** to move closer to the glass. Use the left and right arrows to browse the same case studies as the gallery. Click the display to open a project.
- Select **Arcade** to play Cat Hop. Start with a tap or Space and jump over each obstacle. Escape returns to the cat. Scores last for the current page visit.
- `desktop/machine.js` builds the computer, `desktop/display.js` draws its programs and `desktop/desk.js` handles input, camera transitions and visibility. The opening scene pauses offscreen. Reduced motion disables idle movement and skips camera transitions.
- `images/ew-01.webp` is a 1280 × 1024 transparent render at the starting angle. The live display sits over it on devices without WebGL 2. Check the screen alignment in `desk.css` when changing the model. The handwritten label uses a local subset of Caveat with the license in `fonts/`.

## DevDeck case study

[Inspect the stand](projects/devdeck.html#stand) by dragging, using arrow keys, or choosing **Separate parts**. `desktop/stand.js` loads the model near the viewport. A static render remains available if the graphics context fails.

The [DevDeck print files](https://github.com/wahwaeknoor-2008/wahwaeknoor-2008/tree/main/DevDeck/print) are the source for `desktop/stand.json`. Each part stores the STL's unique vertices in millimetres and a flat array of triangle indices. The two 128 × 64 displays contain sample firmware output encoded as hex, one bit per pixel in row order, most significant bit first. The model uses the assembly transform from the OpenSCAD file.

## 3D hardware lab

Open [the lab](hardware/) from the homepage or jump to a kit with `#uno`, `#esp32`, `#bin`, `#radar` or `#alarm`. The last three scenes illustrate the prototypes described in [Arduino builds](projects/arduino.html). Parts, wiring, scales and test values are simplified for gameplay.

- Drag to rotate or focus the canvas and use the arrow keys. Use + and − to zoom and Home to reset. Select a part to lift it or turn on the exploded view to see all the pieces.
- **Start build** removes five parts. Select a part and choose its numbered spot. A perfect run earns three stars. Switching projects preserves the current round in memory. Only the best star ratings persist on this device in `ew-hardware-scores-v1`.
- **Test model** works before or after a round. Toggle an LED, change the hand distance, scan for the amber dot, or raise the simulated temperature.
- `hardware/catalog.js` contains the parts, placement points, descriptions and test inputs. `models.js` builds the geometry and moving parts, `viewer.js` handles rendering and camera input, and `game.js` manages rounds. Each catalog part corresponds to the model element at the same index.
- The game loads a local [Three.js](https://threejs.org/) 0.180.0 bundle only when WebGL 2 is available. The license and entry point are in `hardware/vendor/`. With Three.js 0.180.0 and esbuild 0.25.10 installed for maintenance, rebuild it with `esbuild hardware/vendor/entry.js --bundle --minify --format=esm --outfile=hardware/vendor/three.min.js --legal-comments=inline`.
- `hardware/previews/` holds still renders for the directory, individual parts and the 2D fallback. Recheck the flat placement points when replacing a render. Without JavaScript, a gallery shows the five complete models.

## Integrations

- The form posts to FormSubmit and returns to `https://eknoorwadhwa.com/thank-you.html`. Delivery depends on the recipient having activated the FormSubmit inbox. Use a mocked request when testing locally to avoid sending live email.
- The interactive GitHub record loads from `eknoor-project-dial.vercel.app`. Its host script, `activity-host.js`, validates the sending window and origin. The embed accepts automatic resizing and motion preferences from the production domains. Local previews may scroll inside the frame.
- The AirTouch video, poster, English captions, résumé PDF, and Haven certificate are served locally. The live project demos are external sites.
- Keep `CNAME`, the policy pages, and the content security policies in sync with hosting and integration changes.

## Before release

Check the gallery and index with keyboard and touch, open search with Ctrl or Cmd + K, and run each simulation. Check light and dark mode, reduced motion, narrow screens, the ten case studies, and legacy redirects. Verify the co-op dates, contact information, project status, and current PDF before publishing.
