# Droplet Backstop site

One-page site for Droplet Backstop ("Bitcoin is the backstop of the agent economy"). Static, no build step, no libraries.
High level only: what the project means and that it is in development. No technical details on purpose.

Run: `python tools/serve.py 8808` (preview config `droplet-backstop`), then open http://localhost:8808

| File | What it is |
| --- | --- |
| `index.html` | Page structure. No words in here. |
| `content.js` | Every word on the page, in English (`en`) and Chinese (`zh`), same keys. Edit words here only. |
| `styles.css` | The look: ivory paper, deep ink, serif headlines, one amber accent. |
| `js/guilloche.js` | Draws the banknote-style line patterns (hero rosette, ribbons, seals) on canvas and moves them slowly. |
| `js/main.js` | Fills the page from `content.js`, language button, scroll reveals, number count-up, card tilt. |
| `assets/` | Favicon and the Droplet Labs logo used in the footer. |
| `tools/serve.py` | Local server that never caches. |

Notes
- Language: button in the top bar, or `?lang=zh` / `?lang=en`. Default is English.
- `?static` freezes all motion (used for full-page screenshots).
- Fonts load from Google Fonts: Instrument Serif, Outfit, JetBrains Mono; Noto Serif SC / Noto Sans SC only for Chinese.
- The certificate card is an illustration with example numbers. Keep the "Illustration" tag on it.
- Live at https://backstop.dropletlabs.xyz/ (GitHub Pages, branch `main`, custom domain set by the `CNAME` file; DNS is a CNAME record in Cloudflare pointing to `dropletlabs-xyz.github.io`). The status section says "In development" and that nothing on the page is an offer of a financial product.
