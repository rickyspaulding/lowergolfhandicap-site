# Lower Golf Handicap

Static site for [lowergolfhandicap.com](https://lowergolfhandicap.com). The free handicap calculator is the home page. Putting guides live on the blog. Nothing here turns on hosting, DNS, or an email account.

## Preview on your computer

```bash
node tests/calc.test.js
node scripts/build.mjs
node scripts/check.mjs
python3 -m http.server 8080
```

Open http://localhost:8080/

`tests/calc.test.js` checks the handicap math (27 cases). `scripts/build.mjs` rebuilds the six articles, the blog index, the privacy page, `sitemap.xml`, `robots.txt`, and `llms.txt` from `content/articles/`. The home page (`index.html`) and the drill plan (`drill-plan.html`) are edited directly.

## Pages

| Page | URL |
|---|---|
| Handicap calculator | `/` |
| Putting tips | `/blog/` |
| How to stop 3-putting | `/how-to-stop-3-putting-lag-putting-drills/` |
| Putting stroke tips | `/putting-stroke-tips-smooth-repeatable/` |
| Pre-round putting warmup | `/pre-round-putting-warmup-routine/` |
| Putts per round for a 15-handicap | `/how-many-putts-per-round-15-handicap/` |
| How a golf handicap is calculated | `/how-is-a-golf-handicap-calculated/` |
| How long to practice putting | `/how-long-should-you-practice-putting-each-day/` |
| 4-week drill plan | `/drill-plan.html` |
| Privacy | `/privacy/` |

## Publish on GitHub Pages

Do this when you want the site public.

1. Push the `main` branch to a **public** GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Set **Branch** to `main` and the folder to **/ (root)**, then save.
5. The file `CNAME` already contains `lowergolfhandicap.com`. In **Settings → Pages → Custom domain**, enter `lowergolfhandicap.com` and save. GitHub will also show a TXT record so you can verify the domain under your profile **Settings → Pages**.
6. When **Enforce HTTPS** becomes available, turn it on.

GitHub serves the files at the root of `main` as they are. There is no build step on GitHub. `.nojekyll` tells GitHub Pages to skip Jekyll. After you edit an article in `content/articles/`, run `node scripts/build.mjs`, then commit the generated HTML along with the Markdown.

## Point the GoDaddy domain at GitHub Pages

Mail for ricky@lowergolfhandicap.com runs on Microsoft 365 through GoDaddy. Leave the nameservers where they are.

In GoDaddy: **My Products → Domains → lowergolfhandicap.com → DNS**.

1. Remove only the old website **A** records on `@` that point at the previous host. The old HubSpot records were `199.60.103.6` and `199.60.103.106`. Leave MX records, SPF TXT records (`v=spf1`), Microsoft TXT records (`MS=`), and the `autodiscover`, `lyncdiscover`, `sip`, and `enterpriseregistration` CNAMEs as they are.
2. Add four **A** records for `@`, TTL 1 hour:
   - `185.199.108.153`
   - `185.199.109.153`
   - `185.199.110.153`
   - `185.199.111.153`
3. Set the `www` **CNAME** to `YOUR-GITHUB-USERNAME.github.io` (the GitHub username only, no repository name).
4. Add the TXT record GitHub shows for the domain check. The host looks like `_github-pages-challenge-YOUR-GITHUB-USERNAME`.
5. If domain forwarding is on, turn it off. Forwarding overrides the A records.

The `CNAME` file in this repo tells GitHub which domain to serve. It is not a record you paste into GoDaddy. The apex domain uses the four A records. The `www` host uses the CNAME above.

GitHub publishes the current A-record addresses in its Pages documentation. If those four addresses differ from what GitHub shows on the custom-domain screen, use the addresses GitHub lists.

After DNS updates (often minutes, sometimes up to a day), open https://lowergolfhandicap.com and https://www.lowergolfhandicap.com. Send a test message to ricky@lowergolfhandicap.com and confirm it arrives.

## Connect the email form to Kit

Kit is not connected. The forms do not send or store what people type. `assets/config.js` is the only place that turns the form on.

1. Create a form in Kit (the free plan).
2. Open the form's embed HTML and copy the `action` URL. It starts with `https://`.
3. Paste it into `kitFormAction` in `assets/config.js`. Leave the email field named `email_address`.
4. Set `lessonsFieldName` to the Kit custom field that should record the optional checkbox "Tell me when virtual golf lessons are available." Kit's free plan includes tagging.
5. Set `kitFormId` and `kitFormIdField` only when the embed HTML includes a hidden id field. Most Kit embeds only need the action URL.
6. Commit and push `assets/config.js`. A rebuild is not required for this change.
7. In Kit, point the form's confirmation link at https://lowergolfhandicap.com/drill-plan.html until the 30-day PDF is ready. Kit's free plan does not include automated email sequences, so the drill plan on the site is the file people can open right away.

The checkbox is optional and starts unchecked.

## Photos

Pictures are real photos from Pexels, saved under `assets/photos/` as WebP. The site does not hotlink them. Credits also appear on the privacy page.

| Photo | Credit |
|---|---|
| Golden-hour green (home hero) | [Thomas Ward](https://www.pexels.com/photo/2828725/) |
| Morning fairway (About) | [10 Star](https://www.pexels.com/photo/green-leaf-trees-on-grass-field-914682/) |
| Green beside the water | [Thomas Ward](https://www.pexels.com/photo/2828724/) |
| Flagstick on the green | [Thomas Ward](https://www.pexels.com/photo/2828726/) |
| Green among the pines | [Pixabay](https://www.pexels.com/photo/164250/) |
| Golfer mid-swing | [Markus Spiske](https://www.pexels.com/photo/person-grass-sport-outdoors-114972/) |
| Golf ball on grass | [cottonbro studio](https://www.pexels.com/photo/6256758/) |
| Golf ball on a tee | [Kindel Media](https://www.pexels.com/photo/6572957/) |

## After the site is live

- Replace `PINTEREST_VERIFICATION_CODE_HERE` in `index.html` with the code from Pinterest → Settings → Claimed accounts → Claim website, then push `index.html`.
- Add https://lowergolfhandicap.com in Amazon Associates under websites.
- Submit https://lowergolfhandicap.com/sitemap.xml in Google Search Console and Bing Webmaster Tools.

Pages that link to Amazon show “#ad — As an Amazon Associate I earn from qualifying purchases” next to the links and in the footer.
