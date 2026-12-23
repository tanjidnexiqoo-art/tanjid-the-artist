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
