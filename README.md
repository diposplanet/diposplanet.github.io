# Dipo's Planet: portfolio site

A small static site built with [Eleventy](https://www.11ty.dev/). No framework, no tracking, no cookies.

## Run it on your computer

```bash
npm install
npm run dev      # opens a live preview at http://localhost:8080
npm run build    # writes the finished site to _site/
```

## Where things live

| What | Where |
| --- | --- |
| Projects (titles, clients, Vimeo links, photos) | `src/_data/projects.json` |
| Name, email, phone, tagline, "draft" switch | `src/_data/site.json` |
| Sections (Love Stories, Brands & Events, ...) | `src/_data/sections.json` |
| Services list | `src/_data/services.json` |
| FAQ | `src/_data/faq.json` |
| Home page layout | `src/index.njk` |
| One page per project | `src/work/project.njk` (generated from projects.json) |
| Styles | `src/assets/css/site.css` |
| Interactions | `src/assets/js/site.js` |
| Photos and loops | `src/assets/media/<project-slug>/` |

## Add or update a project

1. Put its files in `src/assets/media/<slug>/`: a cover (`cover.jpg`, about 1600px wide), an optional short loop (`loop.mp4`, muted, under 4 MB) and a few gallery photos.
2. In `projects.json`, fill in that project's fields:
   - `cover`: `"/assets/media/<slug>/cover.jpg"`
   - `loop`: `"/assets/media/<slug>/loop.mp4"` (or `null`)
   - `vimeo`: the number from the Vimeo link, for example `"912345678"` (or `null`)
   - `gallery`: a list like `[{ "src": "/assets/media/<slug>/01.jpg", "alt": "Bride and groom at the altar" }]`
   - `summary`: one or two sentences about the project
3. Run `npm run build` to check it, then push.

Every photo needs a short `alt` description, so screen readers can describe it.

## Publish

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes it to GitHub Pages. In the repo, go to Settings › Pages and set Source to "GitHub Actions" once.

While `"draft": true` in `site.json`, search engines are asked not to index the site. Set it to `false` at launch, and set `url` to the live address.

## Custom domain later

Add a `src/CNAME` file containing the domain, add `"src/CNAME": "CNAME"` as a passthrough copy in `eleventy.config.js`, point the domain's DNS at GitHub Pages, and update `url` in `site.json`.
