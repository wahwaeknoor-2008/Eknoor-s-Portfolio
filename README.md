# Eknoor Wadhwa portfolio

Personal portfolio for eknoorwadhwa.com. Plain HTML, CSS and JavaScript. No build step and no frameworks.

## Design

A spatial editorial interface: a live 3D particle sculpture, a rotating project atlas, a cinematic entrance and portal transitions. The portfolio opens dark, and light mode is available in the header. Projects appear directly after the introduction; all original sections are retained.

- **Motion:** drag the sculpture or use arrow keys; switch between the knot, galaxy and wave field. Drag or swipe the project atlas, use the arrows or select a project directly. The header motion toggle remembers your choice; system reduced-motion preferences are respected.
- **The map:** every project, role and skill on the page is plotted by topic. Ask a question or tap a suggestion and the closest matches light up. It runs in the browser on the page's own text and sends nothing anywhere.
- **Selected work:** pick a project on the left to read it on the right, with a small flow diagram where one applies. Each project also has its own page under `projects/`.
- **GitHub:** the contribution record uses the public GitHub calendar. The player sits directly in the GitHub section of the homepage. Visitors can spin the record, replay the year, or inspect daily counts there.
- **Search:** press Ctrl K (Cmd K on a Mac) to jump to any section, project or link.
- **Contact:** copy the email with one click, or send a message with the form.
- **Scroll progress:** a small percentage read-out sits bottom right.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The portfolio page |
| `privacy.html` | Privacy Policy |
| `terms.html` | Terms & Conditions |
| `thank-you.html` | Shown after the contact form is sent (not indexed) |
| `style.css`, `universe.css` | Base styles and motion-edition overrides |
| `universe.js` | 3D canvas, procedural project visuals, scroll reveals, portal transitions, motion preferences and project controls |
| `script.js`, `theme-init.js` | Theme switch, project tabs, search palette, copy email, mobile menu, scroll progress |
| `map.js` | The map and the ask box |
| `projects/*.html` | One page per project |
| `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` | Favicons |
| `CNAME` | Custom domain: eknoorwadhwa.com |
| `robots.txt`, `sitemap.xml` | Search engine files for the custom domain |
| `Eknoor-Wadhwa-Resume.pdf`, `haven-guelph-third-place-certificate.jpeg` | Content assets |

## Preview locally

Run `python3 -m http.server 8000` in this folder, then open `http://localhost:8000`. No dependencies or build step required.

## Publish

1. Upload every file in this folder to the root of the GitHub Pages repository, replacing the old versions. Delete the old `styles.css` (with an s), which nothing uses.
2. In the repository, open Settings, then Pages. Confirm the custom domain is `eknoorwadhwa.com` and turn on Enforce HTTPS.
3. At your domain registrar, point the domain at GitHub Pages: four `A` records for the apex domain (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and a `CNAME` record for `www` pointing to `wahwaeknoor-2008.github.io`. Check GitHub's current Pages documentation, as these values can change.
4. Hard refresh after deploying (Mac: Command + Shift + R).

## Contact form

The form sends through FormSubmit to e4wadhwa@uwaterloo.ca. The first submission triggers a one-time confirmation email from FormSubmit. Click the link in it, or messages will not be delivered. The page's Content-Security-Policy already allows `https://formsubmit.co` as a form target.

## Before you publish

- Check that every number on the page is true: 5+ websites, 15+ NFC cards, 1,000+ museum visitors, 500+ volunteer hours, 95%+ admission average.
- `Eknoor-Wadhwa-Resume.pdf` is your latest résumé (Eknoor_Wadhwa_Resume_Final). Replace it under the same name whenever you update the résumé.
- The AI study assistant is not on the résumé and has no link. Confirm it is finished before keeping the "Completed" label.
- Read `privacy.html` and `terms.html`. They describe what this site actually does today. Update them if you add analytics, new third-party services or a different contact method. The terms name Ontario law, so confirm that is what you want.
- The University of Waterloo logo (`uw-logo.png`) is shown unaltered on a white plate. Keep it that way.


## Universe edition
The interactive sculpture, project atlas, procedural project graphics, scroll choreography, motion toggle and portal navigation use plain JavaScript and CSS. No build step required. The personal portrait was removed; social previews use `og-mark.svg`. Upload all files to the repository root; explicitly delete `portrait.png`, `motion.css` and `motion.js` from the old repository.

## Multiverse experiments layer

The original Universe site and its nine project pages are retained. The new Engineering Lab (`#lab`) contains five local browser simulations, a technology-to-project graph built from the existing project tags, a command terminal, and a recruiter dossier. The Journey section has a clickable chronology. The mini-demos are illustrative simulations, not the full original projects; each links to the original case study. AirTouch's actual deployed demo is linked separately. No camera, backend, API key or additional dependencies are required. Text entered in the new sandbox stays in the browser tab. The original contact form, external links and GitHub contribution image still have their original external dependencies.

To preview, run `python3 -m http.server 8000` from this directory and open `http://localhost:8000`. Deploy all files and subdirectories to the existing GitHub Pages repository. Keep `CNAME` unchanged; remove any leftover old portrait asset from the deployed repository if present. The new files are `multiverse.css` and `multiverse.js`.

### Hackathons
The Hackathons section records Haven Guelph (3rd place, Hack Club) and OpenAI Gameathon — Berkeley × Waterloo (participant). The updated one-page résumé is `Eknoor-Wadhwa-Resume.pdf`.
