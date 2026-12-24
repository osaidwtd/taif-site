# Taif public website

Arabic-first site for طَيف. Its job is to get people to the app.

- Public address: https://madebytaif.com (Firebase Hosting site `taif-made`, project `taif-app-f0cbb`)
- Same site on Firebase's own address: https://taif-made.web.app

## Work on it

```sh
npm install
npm test          # builds dist/ and checks it
firebase serve --only hosting --project taif-app-f0cbb
firebase hosting:channel:deploy qa --only taif-made --expires 2d --project taif-app-f0cbb   # private preview
npm run deploy    # tests, then deploys the live site; only from a clean copy of the branch live
npm run check     # checks the live site; add an address to check another one
node tools/check-access.mjs http://localhost:5000   # accessibility, in real browsers; what it needs stands at its top
```

| Where | What |
|---|---|
| `src/config.mjs` | Address, store links, contact details, developer link |
| `src/pages.mjs` | All page text and images |
| `src/layout.mjs` | Head tags, header, footer, store badges |
| `src/legal/*.txt` | Privacy and terms, word for word as published; the accessibility statement |
| `src/boot.js` | What a visitor chose in the accessibility menu, put on the page before it is painted |
| `src/site.css` | The look. Colours at the top are the app's own (`AppColors` in `packages/owtd_fly_core`) |
| `tools/assets.py` | How the images were made from the shop's own photos and the app's screens |
| `tools/og.html` | Source of `static/og.jpg`, the picture people see when the link is shared |

## The look

Owner, 2026-12-23: the first version was too bold; soft like the app, more brand, professional, not overdone. So: cream and white, soft teal for words and buttons, gold only for the one line of light (the slogan أثر من نور) that runs from the words to the app. The full brand colour appears once, in the last card. Words keep at least 4.5 : 1 against what is behind them.

## Accessibility

Owner, 2026-12-24: the same as at Top Nursing Academy, for the law. The Israeli rules ask for Standard 5568 at level AA, a statement in a prominent place, and a way to report what does not work.

- The menu: `ACCESS_MENU` in `src/layout.mjs`, `src/boot.js` keeps the choices (only on the device), `src/site.css` ("Accessibility") says what each one does. On phones the button is a slim tab at the edge, so that it takes no press meant for something else.
- The statement: `src/legal/accessibility.*.txt`, `/accessibility.html`. It says only what was really checked. After a change to the look or the pages run `tools/check-access.mjs`, look at the pages with the menu's choices on, and then set the date in `src/config.mjs`.

## Keep these true

- **Never deploy without `:taif-made`.** The default Hosting site of this project is the old address of the shop's admin panel.
- The branch `live` is what stands on the domain. Work on another branch, have it reviewed, then bring it there: `git push origin HEAD:live`, and `npm run deploy`. When Git refuses the push, `live` has something your branch has not: merge it first, or the deploy would take it off the domain. `main` stays with the old pages.
- The way back is forward: `git revert` what went wrong, push it to `live`, deploy. In a hurry: Firebase console, Hosting, `taif-made`, release history, "Roll back"; then the revert, or the next deploy brings the fault back.
- `/`, `/privacy.html`, `/terms.html` and `/contact.html` are built into the released app. They must keep answering 200.
- `/admin` is for the staff. No page links to it, and search engines are told to leave it out.
  - Without a folder `admin-panel/` here it forwards to `taif-app-f0cbb.web.app` (302, so browsers do not remember it).
  - With it the panel itself stands there, and `npm run deploy` refuses to go live without it from then on. `tools/take-admin.mjs` puts it in: the files into `admin-panel/`, their protection into `firebase.json`. Never edit either by hand. The way to a new version is `apps/taif-admin-web/scripts/deploy_prod.sh` in the app's repository, and only with the owner's word.
  - The panel shares this address with the public pages, so these stay what they are: no script from elsewhere, nothing typed in, the strict policy in `firebase.json`.
- The old pages in the repository root still serve `osaidwtd.github.io/taif-site`, which the stores and app 1.0.4 link to. Leave them until those links have moved.
- App Store: the app is published for the Israel storefront only, so the link needs `/il/`. If more regions open, change `STORES.ios` in `src/config.mjs`, `src/site.js` and the texts that mention it (`download.html`, FAQ).
- App screens were captured from the production app as a guest on 2026-12-23. Retake them when the app's look changes.
- Store badges are Apple's and Google's official artwork. Apple offers no Arabic file through its badge service.
