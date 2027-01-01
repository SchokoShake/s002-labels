# s002-labels

An own label app for the ORGSTA S002 mini sticker printer (thermal, Bluetooth only). Static pages in `web/` with no build step; the browser on the user's device talks to the printer over Web Bluetooth or Web Serial.

## Commands

- Test: `node --test`
- Serve: `systemctl --user start|stop|status s002-labels`; setup and address are in the README under "Serving".

## Hard rules

- Send the printer only these commands: status (`10`), speed (`0A`), darkness (`09`), picture rows (`00`), feed (`02`), and the vendor app's three connect questions: firmware version (`11`), serial number (`12`), flow-control token (`80`). The vendor library also has firmware-update commands, so no page may offer a way to send free bytes.
- Never pair with the printer or change Bluetooth settings on the serving machine. The connection belongs to the browser on the user's device, so nothing here can be tried on hardware without the user.
- This project's Tailscale entry is https port 5002, tailnet only. Never run `tailscale serve reset` or `tailscale funnel`, and leave the machine's other entries alone.

## Pitfalls

- The user service manager reads unit files from the login home (`systemctl --user show-environment` shows it), which is not `$HOME` in every agent session.
- The service sends no cache headers, so a browser keeps a module it has loaded for hours. When a module that pages already load changes, give its import a new `?v=` (as `render.js` has), or a phone runs the new page with the old module.
- The S002 offers FF00 twice, and one of them takes everything without answering or printing: use the one that talks, never simply the first or last. Bluefy reaches only the other one (`docs/vendor-app.md`), so an iPhone or iPad needs another browser.
- Browsers on an iPhone take less than Chrome: name services by `fullId`, add listeners instead of setting `on…`, write pieces that own their buffer (`slice`, not `subarray`), and read a rejection with `answerOf`. Bluefy says that it listens or has written before that is so, and packets written in a burst can be lost. `test/printer.test.mjs` answers as either browser.
- From a browser on Android the S002 is reachable over Low Energy only: Web Serial needs a system pairing, and Android's settings do not pair the S002.

- Labels on people's devices and in shared links name designs and borders by id: never remove or rename one, or change a design's proportions, and add new ones to `test/published.json`.

## Map

- `web/index.html`: the label designer. `web/test/index.html`: the printer test page, kept for diagnosing the printer.
- `web/s002.js`: message builder and reply reader. `web/pacing.js`: writes a job by the chip's allowance. `web/printer.js`: the designer's connection. `web/bluetooth.js`: ids and rejections the way both Chrome and Bluefy take them. `web/render.js`, `web/mono.js`: a label as dots; `web/paper.js`: where the rolls have their middle.
- `web/say.js`, `web/languages/`: the page's languages. Write a text in English as `say('…')` or in the markup, and add it, or a new drawing's name, to every table there.
- `web/designs.js`, `web/borders.js`: the library's drawings, built with `web/art.js`; look at a changed one as dots on `web/test/library.html`. `web/qr.js`: the QR encoder. `web/snap.js`: aligning while dragging. `web/file.js`: labels as files. `web/share.js`: labels as links.
- `test/`: checks of the bytes, the black-and-white conversion, the pacing, the aligning, the label files and links, the QR codes, and that the library can be drawn. `s002-labels.service`: template for the user service.
- `.github/workflows/pages.yml`: every push to main runs the tests, then publishes `web/` at https://schokoshake.github.io/s002-labels/, so everything under `web/` is public.
- `docs/vendor-app.md`: what the vendor app sends and how the printer's replies read; read it before changing messages or the way of writing.

## Maintaining this file

This file holds only what almost every session needs and the code cannot show: what the project is in one short paragraph, plain commands to set up, test, lint, and run, hard rules, pitfalls that already cost someone time, and a short map with one line per folder or entry point.
It never holds how a feature works, feature lists or history, design narrative, balance numbers or measurement results, or long tool option lists; those live in the code, tests, PRs, the README, or a `docs/` file with a one-line pointer here saying when to read it.
A normal feature change does not touch this file: add a line only for a new command, hard rule, or pitfall the next session would otherwise hit, and cut something when the file nears its budget.
Budget: 12000 bytes; a file over it may shrink but never grow, and one under it may not cross it, so cut before adding.
