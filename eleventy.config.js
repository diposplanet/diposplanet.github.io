// Eleventy config: content lives in src/, the built site goes to _site/.
import { readFileSync } from "node:fs";

// Width and height of a JPEG or PNG in src/ (no dependencies). Used so galleries keep
// every photo in its own shape: landscape stays landscape, portrait stays portrait.
const sizeCache = new Map();
function imageSize(src) {
  if (sizeCache.has(src)) return sizeCache.get(src);
  let size = { w: 4, h: 5 };
  try {
    const b = readFileSync(new URL("./src" + src, import.meta.url));
    if (b[0] === 0x89 && b[1] === 0x50) {
      size = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    } else if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        const len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
          size = { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
          break;
        }
        i += 2 + len;
      }
    }
  } catch {}
  sizeCache.set(src, size);
  return size;
}

export default function (config) {
  config.addFilter("imgSize", (src) => imageSize(src));
  config.addPassthroughCopy({ "src/assets": "assets" });
  config.addPassthroughCopy({ "src/googlebd5b91f4a0bb15e0.html": "googlebd5b91f4a0bb15e0.html" });

  // Projects in one place, grouped by section, in the order of src/_data/projects.json.
  // Projects with real media first, placeholders last (stable order otherwise).
  config.addFilter("inSection", (projects, id) =>
    projects
      .filter((p) => p.section === id)
      .map((p, i) => ({ p, i, ready: p.cover || p.loop ? 0 : 1 }))
      .sort((a, b) => a.ready - b.ready || a.i - b.i)
      .map((x) => x.p)
  );
  config.addFilter("scopeLabel", (scope) =>
    scope.map((s) => ({ film: "Film", photo: "Photo", production: "Production" })[s]).join(" / ")
  );
  config.addFilter("absolute", (path, base) => new URL(path, base).href);
  config.addFilter("byId", (list, id) => list.find((x) => x.id === id));
  // Projects marked "hidden": true stay in projects.json but get no page and no card.
  config.addFilter("shown", (list) => list.filter((p) => !p.hidden));
  config.addCollection("shownProjects", () => JSON.parse(readFileSync(new URL("./src/_data/projects.json", import.meta.url), "utf8")).filter((p) => !p.hidden));
  config.addFilter("bySlug", (list, slug) => list.find((p) => p.slug === slug));
  config.addFilter("pad2", (n) => String(n).padStart(2, "0"));
  config.addFilter("year", () => new Date().getFullYear());
  config.addFilter("isoDate", (d) => (d === "now" ? new Date() : new Date(d)).toISOString().slice(0, 10));

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    templateFormats: ["njk", "md"],
    htmlTemplateEngine: "njk",
    // GitHub Pages serves project sites from /<repo>/. Set PATH_PREFIX in the workflow if needed.
    pathPrefix: process.env.PATH_PREFIX || "/",
  };
}
