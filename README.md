# s002-labels

An own label app for the ORGSTA S002 mini sticker printer, to replace the vendor's "Snap & Tag" app.

It is online at **https://schokoshake.github.io/s002-labels/** and needs a browser that can use Bluetooth from a web page: Chrome on an Android phone or a computer, or the free [Wand Browser](https://apps.apple.com/app/wand-browser/id6826445524) on an iPhone or iPad, where Safari cannot by itself. Printing from an iPhone or iPad is not proven yet; the free Safari extension [beacio](https://beacio.com) is another way to try. Bluefy cannot print on the S002 ([why](docs/vendor-app.md#two-ff00-services-and-only-one-prints)). Labels, their pictures and the settings are kept in that browser on that device only: the pages are plain files, and what they send goes to the printer and nowhere else.

It holds two pages: the **label designer** at the main address and the **printer test** under `/test/`. The message format was read out of the vendor's Android app and matches the sibling Vretti TP6-S, whose format is public ([ThermaLabel's protocol description](https://github.com/kumodot/ThermaLabel/blob/main/docs/PROTOCOL_TP6S.md)).

Proven on a real S002 so far: it is found over Bluetooth Low Energy, offers service FF00 with FF01, FF02 and FF03, sends its status every five seconds in the known format, and in the third test printed the test bar and fed paper. Whole labels from the designer print too; the first came out slowly, slightly spotted and with single lines missing, because small pieces of data arrived too slowly and the paper stopped and started. A test strip sent in large packets came out clean, and labels are sent that way since. The vendor's Android app talks to the S002 over Bluetooth serial instead, without pairing, which a web page cannot do; Android's settings do not pair the S002, so from the phone the pages have Low Energy only. [docs/vendor-app.md](docs/vendor-app.md) has what the app sends, byte for byte, what each test showed, and how the designer sends a label.

## The label designer

Open **https://schokoshake.github.io/s002-labels/**.

The label on the green mat is the print itself, dot for dot: 576 dots across the 48 mm the print head covers, 12 to the millimetre. Text, pictures, designs, frames and QR codes come from the buttons at the bottom and are laid out on the label: drag to move, pull the round grip to resize, tap a picked text again to type. To size and turn an item, rest one finger on it and move a second finger, which may lie anywhere on the screen; **Turn** does quarter turns with one finger or a mouse. A picture becomes black and white in one of three ways: photo, pattern or solid. A label runs across the roll or along it and is 10 to 200 mm long.

A dragged item lines up with the label's middle and its margins. It is never pulled there: it follows the finger, rests on a line it reaches while the finger moves a little further, and then goes on from the line, so a place just beside a line can be reached too. A quick drag passes a line without stopping. Two fingers turn an item to any angle, and it rests in the same way when it is straight, upright or upside down. **Auto-align** under the label switches this off and on.

**Designs** opens the library: little designs in groups, lines, and borders, with a search over all of them. A tap puts a design on the label, where it is moved, resized and turned like any item. **Frame** adds a plain frame; its panel changes it to any of the borders, which fit every label size with their corners intact. The drawings are this project's own (`web/designs.js`, `web/borders.js`), made to print 8 mm small; the skating penguins, the dog with a carrot, the standing dog, the two squirrels, the shivering hamster, the mouse with a long tail and the border of daisies and leaves are the owner's pen drawings (`web/pen-drawings.js`), whose fine strokes want more room. `/test/library.html` shows them all as printed dots and names any drawing that loses ink where its shapes overlap.

**QR** adds a code that opens a link or shows a text when a phone scans it. It is printed in whole dots with the white edge a phone needs, and gets the strongest error correction its size has room for. Phones need squares of about a third of a millimetre (4 dots): a short link such as `https://example.com` can be printed 11 mm wide with its white edge, 40 characters take 12.3 mm. The panel says the smallest size for what is typed and warns below it; at an angle the same sizes read as well. These sizes come from a simulated print and have not been scanned off the printer's paper yet.

**Print** connects to the printer when none is connected and prints at once; the button beside it holds copies and darkness. Labels are saved on the device as they change. They wait in the row above the controls, where **Copy** starts a new label from the open one.

**Undo** takes back the last change. The clock beside it shows the label's recent changes as a row of small pictures, each with a word on what was done; a tap on one brings the label back to how it was then. The changes after it stay in the row, paler, and a tap goes forward to them again, until the next change to the label takes their place. Each label has a row of its own with its last 60 changes, which is still there after opening another label or loading the page again. A new or copied label starts an empty one, and saved labels, files and shared links hold only the label as it is. When the browser's room for the page runs out, the changes of the labels that were left alone the longest are forgotten first, so that labels and pictures can still be saved.

**Save** keeps the open label under a name, and **Open** lists the saved labels and brings one back as a label to work on; saving under the same name again replaces what was saved. **Save as a file** also hands the label to the device as a `.s002.json` file with its pictures inside, to keep or send on, and **Open a file** takes such a file in on any device. **All as one file** holds every saved label.

**Share** opens the phone's share sheet with a link that opens the label in this page. The link holds the label itself, compressed, behind its `#`, a part that browsers do not send to the server, so nothing is stored online. The link is also shown as a code that another phone can scan. A label with a photo is too large for a link and is sent as a small `.s002.html` file, which opens the label when it is tapped; **Open a file** takes that file too. A label that arrives is opened and kept among the saved ones under its own name, with a number behind it when that name is taken, so nothing on the receiving device is replaced. A damaged or foreign link or file is refused with a message.

The button with the globe at the top switches the designer between English and German, at any moment and without touching the label. It starts in German in a German browser and in English in any other, and remembers the choice on the device. What stands on a label is never translated. The printer test page and the printer's log are in English only.

**Printer** at the top holds what belongs to the printer: the paper roll, the calibration strip and the two numbers read off it (sideways position, paper after a label), how a job is sent, and **Copy log**, which copies what the page sent and received. The printer cannot measure its paper, so the roll, 57 or 53 mm, is picked once, which gives the position the vendor's app uses for it. The calibration strip shows what both settings lack, each on a scale where 0 is right: the number at the fold is where the middle of the paper really is, the number at the lower torn edge how much paper a label needs more or less. Each number is set as it stands, in steps of half a millimetre, and the page works out the setting from what the last strip was printed with; the sideways position is kept for each roll. A position that was set before the first pick stays.

## The printer test

Open **https://schokoshake.github.io/s002-labels/test/**, or follow the link in the designer's printer settings.

For a printer that stays silent, **Test everything** does it all with one tap: it lists what the printer offers, asks questions on every channel it can write to, with and without confirmation, and feeds a different length of paper in each way, so that one log and the length of the paper tell what the printer heard.

For a printer that does not print, the page also walks through four steps and says for each what a good result looks like and what to try if it fails:

1. Find the printer, list everything its Bluetooth services hold, and say whether the printer talks.
2. Ask the questions the vendor app asks at connect, in both ways of writing, and report which way the printer answers.
3. Feed paper only.
4. Print the test bar.

For one that prints badly it has a check print, 2 cm long, sent as the designer sends labels and at the sideways position set there. It says what to look for on it.

The log at the bottom records every byte sent and received, with its meaning in words, and can be copied. Plan B on the same page does steps 2 to 4 over Bluetooth serial, for a computer whose Bluetooth settings pair the S002.

If nothing prints, the page asks for two recordings and gives the steps: screenshots from the nRF Connect app, which lists every service of the printer, and Android's Bluetooth log of the vendor app printing one label. The log arrives as a bug-report zip. Sent with the Tailscale app to a computer, it is fetched there with `sudo tailscale file get ~/Downloads`. Inside the zip the recording is `FS/data/misc/bluetooth/logs/btsnoop_hci.log` on most phones; `btmon -r btsnoop_hci.log` reads it.

The Bluetooth connection is made by the browser on the device that opens the page, not by the machine that serves it.

## What the pages send

Only what the vendor app sends around a print job, built in `web/s002.js`: its three connect questions (flow-control token, firmware version, serial number), then speed, darkness, picture rows, feed. The test page's contents are fixed; the designer's picture rows are the label. There is no field for free bytes, on purpose: the vendor library also knows firmware-update commands, and nothing in this project may send them.

## Serving

Every push to `main` runs the tests and, when they pass, publishes `web/` to the public address with GitHub Pages (`.github/workflows/pages.yml`).

To serve the pages from an own machine instead, a systemd user service, `s002-labels`, serves `web/` on `127.0.0.1:5002`. Tailscale publishes that port over https inside the tailnet only; browsers allow Bluetooth from a web page only on https.

| | |
|---|---|
| Start | `systemctl --user start s002-labels` |
| Stop | `systemctl --user stop s002-labels` |
| Check the service | `systemctl --user status s002-labels` and `curl -sI http://127.0.0.1:5002/` |
| Check the address | `tailscale serve status` and `curl -sI https://<this-machine>.<your-tailnet>.ts.net:5002/` |

The service starts with the login session. To set everything up again, run this in the checkout that should be served:

```sh
mkdir -p ~/.config/systemd/user
sed "s|@CHECKOUT@|$PWD|" s002-labels.service > ~/.config/systemd/user/s002-labels.service
systemctl --user daemon-reload
systemctl --user enable --now s002-labels
sudo tailscale serve --bg --https=5002 http://127.0.0.1:5002
```

`sudo tailscale serve --https=5002 off` takes the page off the tailnet again. On a machine with other Tailscale entries, never run `tailscale serve reset`: it takes them all off.

## Languages

Every text is written in English where it is used, in the markup or as `say('…')`, and `web/languages/de.js` holds the German under that English text, with the German names and search words of the library's drawings. Another language is one more table in `web/languages/`, named in `LANGUAGES` in `web/index.html`. `node --test` names each text and drawing that a table lacks.

## Tests

`node --test` checks that the bytes the pages send are the ones the vendor library builds, that the status of the first real S002 is read as the library reads it, how a picture becomes black and white, that picking a paper roll moves the printed dots, and how a job is sent to a simulated printer that grants and withdraws its allowance. For the designer it checks that a dragged item rests on a line and leaves it without a jump, that an item follows two fingers and rests on right angles, that a label can go back and forward through its changes and that these give way when the device is full, that a label comes back from its file and its link as it went in, that a damaged or hostile one is refused or reduced to what can be drawn, that QR codes are the ones two independent readers have read back, that every language has all texts and all names of the library, that every design and border of the library can be drawn, and that none a label may name has left the library (`test/published.json`; a new one is added there).

## Credits

The message layout, the reply reading and the counting of FF03's allowance are adapted from [ThermaLabel](https://github.com/kumodot/ThermaLabel) (MIT, see `LICENSE-ThermaLabel.txt`).

The library's designs and borders are drawn for this project; the penguins on roller and inline skates, the dog with a carrot, the standing dog, the two squirrels, the shivering hamster, the mouse with a long tail and the border of daisies and leaves are the owner's own pen drawings, traced from paper. None comes from an icon set, a font or an emoji. The QR encoder is written for it too.
