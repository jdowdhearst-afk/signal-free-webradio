# Signal Free Radio

`Signal Free Radio` is a lightweight web-based radio and music streaming application built as a static site.

That makes it a strong fit for Cloudflare Pages on the free plan.

## Features

- Browse a live public radio catalog from Radio Browser
- Search by station name
- Filter by region and genre
- Play streams directly in the browser
- Save favorites in `localStorage`
- Add custom stream URLs

## Run Locally

From this folder:

```bash
python3 serve.py
```

Then open [http://127.0.0.1:4173](http://127.0.0.1:4173).

You can also use:

```bash
python3 -m http.server 4173
```

## Cloudflare Pages

This app does not need a build step. The deployable folder is the `web-radio-app` folder itself.

### Recommended: Git Integration

Use this if you want easy updates later.

1. Put this project in a GitHub repository.
2. In Cloudflare, go to `Workers & Pages`.
3. Choose `Create application`.
4. Choose `Pages`.
5. Choose `Import an existing Git repository`.
6. Select your repository.
7. Use these settings:

- Framework preset: `None`
- Build command: leave blank
- Build output directory: `web-radio-app`
- Root directory: leave blank unless you move this app into its own repo

After the first deploy, Cloudflare will give you a `*.pages.dev` URL you can share with coworkers.

### Fastest: Direct Upload

Use this if you want to publish right away from your computer.

1. In Cloudflare, go to `Workers & Pages`.
2. Choose `Create application`.
3. Choose `Pages`.
4. Choose `Upload assets`.
5. Upload the `web-radio-app` folder.

Important:

- A Direct Upload Pages project cannot later be converted into Git integration.
- If you think you will keep iterating on this app, Git integration is the better long-term choice.

## Optional Wrangler CLI Deploy

If you prefer deploying from the terminal after installing Node.js:

```bash
cd "/Users/jdowd/Documents/New project/web-radio-app"
npx wrangler pages project create
npx wrangler pages deploy .
```

## Notes

- Favorites and custom stations are stored per browser, so your coworkers will not automatically share the same saved stations.
- Some public stations may appear in search but still fail to play if the source stream blocks browser playback or cross-network access.
- If you want a shared catalog, shared favorites, or a private company-only experience, the next step would be adding a small backend and authentication.
