# CALI SORT CLUB

A 50-second mobile puzzle arcade game for **CALI Coffee Shop, Nice**.
Sort drinks by a rule. The rule keeps changing. Pure HTML + CSS + vanilla JavaScript, fully static, no dependencies, no tracking, no external assets.

## Files

| File | Purpose |
|------|---------|
| `index.html` | Page structure and inline SVG background |
| `styles.css` | CALI visual identity, mobile layout, animations |
| `game.js` | Data, rule engine, challenge generator, game engine, UI |
| `logo.png` | CALI logo (transparent background), used on the home screen, end screen and as icon |
| `README.md` | This file |

All five files must sit in the **same folder** (the root of the repository).

## Publish with GitHub Pages (no terminal needed)

1. Sign in at <https://github.com> and click **New repository**. Name it e.g. `cali-sort-club`, choose **Public**, tick **Add a README file** (or not), click **Create repository**.
2. In the repository click **Add file → Upload files**. Drag in `index.html`, `styles.css`, `game.js` and `README.md` (replace the README if GitHub created one). Click **Commit changes**.
3. Open **Settings → Pages**.
4. Under **Build and deployment → Source** choose **Deploy from a branch**. Branch: **main**, folder: **/ (root)**. Click **Save**.
5. Wait 1–2 minutes and refresh. The page shows your address:
   `https://YOUR-USERNAME.github.io/cali-sort-club/`
6. Open that address on an iPhone in Safari and test it.
7. Make a QR code of that address (any free QR generator) and print it for the shop.

To update the game later: open a file on GitHub, click the pencil icon, edit, **Commit changes**. The site refreshes in about a minute.

## Other free hosting (alternative to GitHub Pages)

The game is 100% static, so any static host works. **Cloudflare Pages** is recommended (free, no bandwidth limit, commercial use allowed).

- Cloudflare: *Workers & Pages → Create → Pages → Upload assets*, name the project (e.g. `cali-sort-club` gives `cali-sort-club.pages.dev`), drag in the 5 files, **Deploy**.
- Netlify: <https://app.netlify.com/drop>, drag the folder containing the 5 files.
- Avoid Vercel's free "Hobby" plan: it is for non-commercial use only.

**Custom domain / QR code tip:** print the QR code with a URL you control (e.g. `jeu.your-domain.fr`) so you can change host later without reprinting.

## How to play

1. A rule appears at the top (for example **HOT or COLD?**).
2. A drink appears. Tap the correct button.
3. After a few drinks the rule changes. The same drinks come back under new rules.
4. You have **50 seconds of play time** (the clock pauses during banners). Correct answers build a combo multiplier (x2 after 5, x3 after 10). A wrong answer costs 30 points and resets the combo, nothing more.

### Round types
- **Basic**: two categories (hot/cold, caffeine, milk).
- **Three categories**: coffee/fruity/creamy, caffeine "buzz" check, coffee/tea/neither.
- **DOUBLE TROUBLE**: YES only if both conditions are true (e.g. COLD + CAFFEINE).
- **FLIP MODE**: halfway through, the buttons swap sides.
- **SPEED ROUND**: short decision window, points x1.5.
- **ODD ONE OUT**: three drinks, tap the one that differs on the named attribute.
- **MEMORY MIX**: memorize 3 drinks, then call six drinks SEEN or NEW.

Perfect rounds give a bonus. Tap a banner to skip it.

## Editing the content

- **Drinks**: `DRINKS` array in `game.js`. Each has `temp`, `caffeine`, `milk`, `flavor`, `base` and an `art` description. Use `null` for `flavor`/`base` when the answer would be debatable; the drink is then simply not used in that rule.
- **Rules**: `RULES` object. Each rule lists its categories and a `classify(drink)` function.
- **Timing and scoring**: `CONFIG` at the top of `game.js`.
- The game logs a warning in the browser console if the data ever becomes inconsistent.

## Tests

The game logic (rules, generator, scoring, timers, pause, replay) was run through automated Node.js tests during development. The visual layout and touch behavior were **not** tested on a real iPhone: please check on your device.
