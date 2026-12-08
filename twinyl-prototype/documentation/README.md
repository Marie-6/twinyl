# Twinyl — one recorded interaction

Author: Marie (design and prototype)
Source: `index.html` in this folder, SHA-256 starting `7b72dd255232` (no git history; the file has no real modification date)
Recorded: 2026-12-06
Method: [How to make a project video](https://course-production-b83a.up.railway.app/portal/#course/project-documentation). Playwright records the browser, FFmpeg cuts the clip, and this README explains the take.

## The design question

Person and task: a record buyer wants Kind of Blue and is choosing between a new copy and a cheaper used one.
Rule to preserve: each used copy shows its grade in plain words, and the cart and checkout keep the exact copy (pressing and grade) that was added.

## What ran

Browser / viewport: Playwright 1.65.2, headless Chromium, 1440 × 900, device scale 1, opened from `file://`
Input: real controls only. The script moves and clicks the mouse, scrolls the wheel and types. No page code changed. The cart starts with the prototype's 3 sample records. The checkout address comes from the prototype's own "Fill a demo address" link.
Steps:
1. Home: wait on the hero, then scroll through the page and back up.
2. Type `kind of blue` in the header search and press Enter.
3. Open the Kind of Blue result.
4. Click the **Used · 6** tab.
5. In Compare versions, open the 2015 Columbia reissue row and click **Add to cart** on the "Plays great (VG+)" copy.
6. Click **Cart**, scroll the cart, then click **Check out**.
7. Click **Fill a demo address** and scroll the checkout form.

| Check | Expected | Observed | Evidence |
| --- | --- | --- | --- |
| Search | "kind of blue" lists the album | pass: 1 matching title | `report.json`, clip 9–14 s |
| Result card | opens the product page | pass: `#p-0` | clip 14 s |
| Used tab | main offer switches to a used copy | pass: button reads "Add used copy to cart" | `02-used-offer.png`, clip 17 s |
| Version row | lists its graded copies | pass: row opens | `03-versions.png`, clip 20 s |
| Add a graded copy | cart count goes up by one | pass: 3 → 4, toast "…Plays great added to cart" | `04-added.png`, clip 24 s |
| Cart | lists the added copy | pass: "4 records · 1 new, 3 used copies" | `05-cart.png`, clip 27 s |
| Check out | opens guest checkout with the same 4 records | pass: `#checkout` | `06-checkout.png`, clip 33 s |

No page errors were reported during the run.

## The files

- Raw recording: `run-1796597504419/capture.webm` (43.8 s, 1440 × 900)
- Chosen clip: `twinyl.mp4`, now in the portfolio repo at `portfolio/video/twinyl.mp4`. It starts at 0.9 s of the raw take and runs 41.5 s. It is scaled to 1280 × 800 at 30 fps, H.264, with no crop. ffprobe output is in `twinyl-export.json`.
- Stills: `run-…/01-home.png` … `06-checkout.png`
- Check report: `run-…/report.json`. Its `marks` give the time each section starts in the raw take.
- Recorder: `record.mjs`
- Sound / captions: none. The prototype has no sound that the flow uses, and the clip has no audio and no captions.

Re-record and re-cut (Playwright installed, run from this folder):

```sh
npm install playwright && npx playwright install chromium
node record.mjs        # writes documentation/run-…/capture.webm, stills, report.json
ffmpeg -n -ss 0.9 -i capture.webm -t 41.5 -vf "scale=1280:-2,fps=30" -c:v libx264 -crf 22 -preset slow -pix_fmt yuv420p -an -movflags +faststart twinyl.mp4
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height -of json twinyl.mp4
```

## Two more demos (same method)

Both are saved in `portfolio/video/`. Their scripts and check reports are also in `portfolio/video/recording/`.

| Clip | Script | Raw take | Cut | Checks |
| --- | --- | --- | --- | --- |
| `twinyl-interaction.mp4`: how each interaction works, on the motion spec page (`#spec`) and one product page. It replaces the earlier fast shopper-flow clip (`interaction.mjs`, `interaction-1796603363393/`, kept here) | `interaction-spec.mjs` | `interaction-spec-1796606627186/` | 0.8 s + 28.4 s, 960×600 crop scaled to 1280×800 | 5/5 pass |
| `twinyl-motion.mp4`: motion tour at real speed | `motion.mjs` | `motion-1796603309036/` | 1.0 s + 35.3 s | 6/6 pass |

The motion tour shows hero parallax and scroll reveals, the mega menu opening on hover, and the needle hover on buttons. It also shows the sleeve turning into a record on cover hover, with the tonearm cursor and a scratch, then the save heart, the New/Used tab slide, the add-to-cart loader, toast and cart bump, and the tracklist needle-drop scrub. The motion tour is not sped up, so its timings are the ones in the motion spec.

## Credits and limits

Project design/code: Marie
Recording / editing help: Claude (AI assistant) wrote the Playwright script and the FFmpeg command. Tools: Playwright, FFmpeg.
External media / test input: album cover art belongs to the record labels and artists. The hero photo and payment logos are from the prototype's `img/` folder. The cart contents, prices, reviews and demo address are the prototype's own sample data.
What this run does not establish: this is a scripted run, not a person shopping. Headless Chromium does not draw a system cursor; the dot in the clip is the page's own pointer. Only desktop width was tested, not mobile. The run stops at the checkout form, so delivery and payment were not tested. Nothing here shows whether real shoppers understand the grades.

Next design decision: record the mobile layout (about 390 px wide) with the same steps, to check that the used-copy grades and the swap suggestion still read clearly on a phone.
