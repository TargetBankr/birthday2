# Birthday site

A hand-made birthday page: locked until midnight, then a photo timeline, a cake you blow out through the mic, and a sealed letter.

## Put it online (10 minutes)

1. Create a new GitHub repo. Name it something boring (`notes`, `project-x`) so they can't stumble on it. Keep it **public** — free GitHub Pages and auto photo loading both need that.
2. Upload every file in this folder (keep the `photos/` and `music/` folders).
3. Repo → **Settings → Pages** → Source: *Deploy from a branch* → `main` / `root` → Save.
4. Your link: `https://YOURNAME.github.io/REPO/`

## Add photos

- Upload them into `photos/`, deleting the 3 sample ones.
- Name them in order: `01-first-meet.jpg`, `02-goa-trip.jpg` … The file name turns into the caption (`goa trip`) unless you write your own one in the edit panel.
- Keep each photo under ~1 MB. Compress them on your phone first or use squoosh.app.

## Edit everything

Open `https://YOURNAME.github.io/REPO/admin.html`:

1. Change the name, texts, letter, captions, colours, candle count and unlock time.
2. **Load photos from repo** lists your uploaded photos so you can add captions/dates and reorder them.
3. **Preview** shows the real site with your edits, past the lock.
4. **Download config.js** → upload it to the repo and replace the old one. The site updates in about a minute.

You can also just edit `config.js` directly on GitHub.

## Useful links

| Link | What it does |
|---|---|
| `/` | The real site (locked until the unlock time) |
| `/?peek` | Skip the lock, so you can test it |
| `/admin.html` | Edit panel |

## Music (optional)

Upload an mp3 to `music/`, then put `music/yourfile.mp3` in the edit panel's Music box. It starts when they tap "open it".

## Before you send the link

- Write the letter yourself. The placeholder paragraph in brackets is where the real stuff goes.
- Open the link on your phone once and test the mic. It only works over https, so github.io is fine.
- Anyone who opens `config.js` can read the letter early. Don't send the link until the 18th.
