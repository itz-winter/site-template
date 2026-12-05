# Template Site

A static, dependency-free website template with a responsive layout, sample content, theme presets, and a built-in asset browser. It is suitable for personal sites, documentation-style pages, portfolios, and other small static sites.

The project uses HTML, CSS, and plain JavaScript; it does not require a package manager or build step.

## Included pages and features

- `index.html` — the main page, with a hero section, cards, navigation, sample social buttons, and a pagedoll/speech-bubble demo.
- `subpage1.html` — an example additional page.
- `browse.html` — a file-browser interface for the contents of `root/`.
- `404.html` — a custom not-found page.
- `site.css` — the default stylesheet.
- `css/` — alternate themes that can replace or supplement `site.css`.
- `root/` — the default asset directory for images, audio, icons, and other media.
- `_redirects` — hosting redirects in a Netlify-compatible format.
- `scripts/` — Node.js maintenance scripts for the sitemap and asset manifest.

## Getting started

1. Download or clone the repository.
2. Open `index.html` directly in a browser for a quick preview, or serve the project through a local static server.
3. Replace the placeholder text, headings, links, images, and social profiles throughout the HTML files.
4. Edit `site.css` or copy a preset from `css/` over `site.css`.
5. Run the maintenance scripts after adding or removing assets and public pages.

A local static server is recommended because `browse.html` loads `assets-index.json` with `fetch()`.

### Preview with Python

If Python is available:

```sh
python -m http.server 8000
```

Then visit `http://localhost:8000/`.

### Preview with Node.js

Node.js provides no built-in development server in this project, but an existing static-server package can be used. For example:

```sh
npx serve .
```

If no package is intended to be installed globally, run the command in the project directory and follow the package prompts.

## Customising the site

### Page content

The page markup is plain HTML. Update it in place, or add a new `.html` file and add a link to it in the relevant navigation markup.

If a new page uses relative assets, link them relative to the new file's location. Links to the shared site stylesheet can use `site.css` from the project root, while nested pages must adjust the path accordingly.

Keep these sample elements in mind while editing:

- Update the meta description, Open Graph metadata, and `<title>` in each page head.
- Replace `example.com` placeholder URLs and “Your Name” footer text.
- Replace placeholder social-ne
twork names and profile links.
- Replace placeholder alt text and decorative text such as “Pagedoll Speech”.
- Update the copyright and last-modified text generated near the bottom of `index.html` if needed.

### Themes

The default theme is defined in `site.css`. To use a preset, replace `site.css` with a preset from `css/`, or edit `site.css` directly:

```sh
cp css/forest.css site.css
```

On Windows Command Prompt, use:

```bat
copy css\forest.css site.css
```

Available presets are:

- `ammonite.css`
- `arctic.css`
- `copper.css`
- `dawn.css`
- `ember.css`
- `forest.css`
- `midnight.css`
- `ocean.css`
- `paper.css`
- `rose.css`
- `sakura.css`
- `slate.css`
- `twilight.css`
- `void.css`

The `css/lorem.html` file is a preset/content preview rather than a required page.

### Assets

Place site assets in `root/` and subdirectories beneath it. The existing template references assets from paths such as:

- `root/.internal/favicon.png`
- `root/.internal/pagedoll.png`
- `root/.internal/icons/`
- `root/png/template-cover-image.png`
- `root/ogg/YIPPEE.ogg`

Use paths relative to the HTML file when linking assets. For example, pages in the project root can reference `root/png/template-cover-image.png`.

## Asset browser

`browse.html` provides a searchable, navigable view of the assets declared in `assets-index.json`. It includes folder navigation, breadcrumbs, back/forward controls, file sizes, and file-type icons.

The manifest is not updated automatically. After adding, removing, or moving files under `root/`, run:

```sh
node scripts/generate-assets-index.js
```

Run it from the project directory. The script writes `assets-index.json` and creates entries for both directories and files. Commit or publish the regenerated JSON with the site.

For optional image-picker mode, open:

```text
/browse.html?select=image
```

In this mode, raster image files display a **Choose** action that sends an `azurr-asset-selected` message to the parent window. SVG files are not offered by that action. This mode is intended for embedding `browse.html` in a parent interface that listens for the message.

## Sitemap and robots

Both `sitemap.xml` and `robots.txt` contain `https://example.com` placeholders. Before publishing, replace those placeholders with your actual domain.

Generate `sitemap.xml` with:

```sh
node scripts/generate-sitemap.js
```

Run it from the project root. By default, the script:

- scans the project directory recursively;
- adds HTML pages and assets (controlled by `INCLUDE_ASSETS`);
- converts `index.html` to `/` and other HTML filenames to extensionless routes;
- assigns the home page priority `1.0` and discovered routes priority `0.7`;
- writes `lastmod` dates from filesystem modification times;
- writes `sitemap.xml` in the project root.

Before running it, review these values near the top of `scripts/generate-sitemap.js`:

```js
const BASE_URL = 'https://example.com';
const TARGET_DIR = './';
const OUTPUT_FILE = './sitemap.xml';
const INCLUDE_ASSETS = true;
```

You can also adjust `IGNORE_FILES`, `IGNORE_EXTENSIONS`, and `IGNORE_DIRECTORY` to exclude private pages or directories. JavaScript, CSS, JSON, and several metadata/archive extensions are ignored by the current configuration.

The sitemap should contain URLs that are publicly accessible and not blocked by redirects or robots rules. If assets should not appear in the sitemap, set `INCLUDE_ASSETS = false` or add them to the ignore configuration.

## Hosting

This is a static site and can be deployed to a static host or a web server that serves the project files.

Before deployment:

1. Replace all `example.com` and placeholder profile URLs.
2. Replace placeholder names and alt text.
3. Run `generate-assets-index.js` if asset contents changed.
4. Set the real domain in `generate-sitemap.js` and `robots.txt`, then run `generate-sitemap.js`.
5. Replace the sample domain in `sitemap.xml` and submit the sitemap to the search engine tools you use.

The `_redirects` file is a hosting-rule file for platforms that support this format. It currently provides:

- `/sitemap` → `/sitemap.xml` with status `200`;
- clean `404` responses for `editor.md`, `.gitignore`, and `README.md` instead of serving them.

Those rules require a compatible host; they do not apply when files are served from an arbitrary local web server or preview tool.

## Project structure

```text
.
├── 404.html                 # Custom not-found page
├── browse.html              # Asset browser page
├── browse.css               # Asset browser styles
├── browse.js                # Asset browser behaviour
├── index.html               # Main sample page
├── index.js                 # Pagedoll and shared client behavior
├── subpage1.html            # Example additional page
├── site.css                 # Active default stylesheet
├── assets-index.json        # Generated root/ asset manifest
├── sitemap.xml              # Generated/maintained sitemap
├── robots.txt               # Search crawler directives
├── _redirects               # Static-host redirects
├── css/                     # Alternate theme presets
├── root/                    # Default asset directory
└── scripts/
    ├── generate-assets-index.js
    └── generate-sitemap.js
```

## Maintenance notes

- Keep `assets-index.json` current whenever files under `root/` change.
- Keep `sitemap.xml` current after changing public URLs.
- Test all internal links, including links in nested pages.
- Test with JavaScript enabled and with an ordinary static server; the asset browser uses `assets-index.json` and browser fetch APIs.
- The project does not currently include a license file or an existing package manifest. Add a license and relevant setup documentation if the template will be redistributed as a public project.

