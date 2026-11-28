# ManuArt project website

Static project page for **ManuArt: Manufacturable Articulated 3D Asset Generation**.

## Open locally

Open `index.html` in a modern browser with WebGL enabled. No build step or local server is required. Keep the accompanying files and folders together.

## Host on GitHub Pages

This directory is self-contained and uses relative asset paths. When the repository is published through GitHub Pages, it can be served at `/manuart/`.

## Files

- `index.html`: main project page.
- `viewer.html`, `viewer.bundle.js`: interactive 3D viewer.
- `page.js`, `local-data.js`: page interactions and model loading.
- `style.css`, `template/`: page styles.
- `assets/`: videos, images, model geometry, functional states, joint relations, and captions.
- `vendor/LICENSE`: bundled Three.js license.

Click a result preview to inspect its model. Functional-state selections stop autoplay and transition to the selected state. Driver joints can be adjusted interactively; coupled joints follow their source relations.
