# tanjidtheartist: website + admin panel

## Start
Double-click `start-website.command` (Mac), or in Terminal:

    cd this-folder
    node server.js

- Website: http://localhost:8000
- Admin:   http://localhost:8000/admin  (the first time, you choose a password)

Needs Node.js 18 or newer (https://nodejs.org). No `npm install` needed.

## What you can edit in the admin
Every text, photo, video, section, client logo, service, the About bio and timeline,
contact details, social links (YouTube included) and the footer logo and links.
Portfolio sections can be added, renamed, reordered, hidden or deleted, and each one
takes posters (images) and videos. Click **Save changes** (or Cmd+S) to update the site.

## Where things live
- `data/content.json`: all site content (the admin writes this)
- `data/backups/`: a copy of the previous content every time you save (last 40 kept)
- `public/uploads/`: files you upload from the admin
- `public/`: the website itself (index.html, site.js, admin.html, media)

## Forgot the password?
Delete `data/admin.json` and open /admin again to set a new one.

## Putting it online
Any host that runs Node works (Render, Railway, a VPS). Upload the whole folder, run
`node server.js`, set `PORT` if the host asks, and optionally `ADMIN_PASSWORD`.
Keep `data/` and `public/uploads/` on persistent storage so edits survive restarts.


## Put it online with GitHub + Vercel
The folder is ready for Vercel as it is (`vercel.json` and `api/index.js` are included).
1. Put the whole folder in a GitHub repository. GitHub Desktop is easiest: it skips the private files listed in `.gitignore`
   (your admin password file and the backups). If you upload through github.com instead, do not upload `data/admin.json` or `data/backups/`.
2. In Vercel, import the repository. Framework preset: **Other**. Leave the build settings empty and deploy.
3. The live site is read-only: edit on your computer at http://localhost:8000/admin, then push the changed
   `data/content.json` (and anything new in `public/uploads/`) to GitHub. Vercel updates the site in about a minute.
4. When you have a domain, put it in Admin → Site & profile → Website address and push again.

`templates/index.html` is the page layout. Text and media come from `data/content.json`.
