# Jersey City parking enforcement cards — web embeds

Upload **index.html** to a GitHub repository with Pages turned on, then embed any card in a Ghost post.
Embedded cards use a light look (white background, black text). Opening index.html with no `?card=` shows the full dark deck.

## 1. Put the file on GitHub (about 5 minutes)
1. Sign in at github.com, click **+** (top right) → **New repository**.
2. Name it `jc-parking`, choose **Public**, click **Create repository**.
3. On the new repository's page, click **uploading an existing file**, drag in **index.html**, then click **Commit changes**.
4. Go to **Settings** → **Pages** (left menu). Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to **main** and folder **/ (root)**, then **Save**.
5. Wait a minute or two and refresh that page: it shows your address, `https://YOUR-USERNAME.github.io/jc-parking/`. Open it to check the full deck loads.

To update later, upload a new index.html to the same repository (it replaces the old one); the site updates in a minute or two.

## 2. Set up Ghost once
In Ghost admin: **Settings** → **Code injection** → **Site footer**, paste the contents of **ghost-code-injection.html**, and save.
This lets each card size itself. Without it, give each iframe a fixed height (e.g. `height:1400px`).

## 3. Embed a card
In a post, type `/html` to add an **HTML card**, and paste (replace YOUR-USERNAME and the card name):

```html
<iframe src="https://YOUR-USERNAME.github.io/jc-parking/?card=sunday"
        style="width:100%;border:0" loading="lazy"
        title="Sunday enforcement" data-jc-embed></iframe>
```

Keep `data-jc-embed` in the tag; the auto-height script looks for it. Each card keeps its own year and "Reported via" filters.

## Card names

| Name for `?card=` | Card |
|---|---|
| `hero` | When a complaint is resolved… |
| `outcome` | What happens after a resolved complaint |
| `trend` | Enforcement over time |
| `perday` | Summonses per day |
| `bytype` | Summons rate by what was reported |
| `crosswalk` | Blocking a crosswalk |
| `permit` | Permit parking |
| `wardmap` | Summons rate by ward |
| `wardtypes` | What each ward reports |
| `typewards` | Each complaint type, ward by ward |
| `nbhd` | Summons rate by neighborhood |
| `hotspot` | Complaint hotspots vs. enforcement |
| `wardmonth` | Summons rate by ward, month by month |
| `wardhour` | Summons rate by time of day, by ward |
| `reporters` | A few blocks, a lot of complaints |
| `time` | Time to respond |
| `timedist` | Time from complaint to a response |
| `wait` | Waiting for an officer |
| `waitout` | The longer the wait, the fewer the tickets |
| `sunday` | Summons rate by day of the week |
| `sundayyears` | Sunday summons rate, year by year |
| `hour` | Summons rate by time of day |
| `holiday` | Holidays |
| `storm` | The January 25, 2026 snowstorm |
| `appendix-a` | Appendix A: Methodology |
| `appendix-b` | Appendix B: “Condition confirmed, report taken” |
| `appendix-c` | Appendix C: Notes on the data |
| `appendix-d` | Appendix D: What the app shows that the city's records don't |

## Source files
The data and code behind the cards are in [`source/`](source/).
