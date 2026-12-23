# s002-labels

An own label app for the ORGSTA S002 mini sticker printer, to replace the vendor's "Snap & Tag" app.

So far it holds one page, the **printer test**. Its message format was read out of the vendor's Android app and matches the sibling Vretti TP6-S, whose format is public ([ThermaLabel's protocol description](https://github.com/kumodot/ThermaLabel/blob/main/docs/PROTOCOL_TP6S.md)).

Proven on a real S002 so far: it is found over Bluetooth Low Energy, offers service FF00 with FF01, FF02 and FF03, and sends its status every five seconds in the known format. The first print attempt over Low Energy printed nothing. The vendor's Android app talks to the S002 over Bluetooth serial instead; [docs/vendor-app.md](docs/vendor-app.md) has what it sends, byte for byte, and how the first attempt differed.

## The printer test

Open **https://pop-os.tail55a2be.ts.net:5002/** inside the tailnet, in Chrome on a laptop or an Android phone. On an iPhone use the free Bluefy browser; Safari cannot use Bluetooth from a web page.

The page walks through four steps and says for each what a good result looks like and what to try if it fails:

1. Find the printer and list what its Bluetooth services hold.
2. Ask the questions the vendor app asks at connect, in up to four ways of writing, and report which way the printer answers.
3. Feed paper only.
4. Print the test bar.

Plan B on the same page does steps 2 to 4 over Bluetooth serial, the vendor app's own channel. The log at the bottom records every byte sent and received, with its meaning in words, and can be copied.

The Bluetooth connection is made by the browser on the device that opens the page, not by the machine that serves it.

## What the page sends

Only what the vendor app sends around a print job, with fixed contents, built in `web/s002.js`: its three connect questions (flow-control token, firmware version, serial number), then speed, darkness, picture rows, feed. There is no field for free bytes, on purpose: the vendor library also knows firmware-update commands, and nothing in this project may send them.

## Serving

A systemd user service, `s002-labels`, serves `web/` on `127.0.0.1:5002`. Tailscale publishes that port over https inside the tailnet only; browsers allow Bluetooth from a web page only on https.

| | |
|---|---|
| Start | `systemctl --user start s002-labels` |
| Stop | `systemctl --user stop s002-labels` |
| Check the service | `systemctl --user status s002-labels` and `curl -sI http://127.0.0.1:5002/` |
| Check the address | `tailscale serve status` and `curl -sI https://pop-os.tail55a2be.ts.net:5002/` |

The service starts with the login session. To set everything up again, run this in the checkout that should be served:

```sh
mkdir -p ~/.config/systemd/user
sed "s|@CHECKOUT@|$PWD|" s002-labels.service > ~/.config/systemd/user/s002-labels.service
systemctl --user daemon-reload
systemctl --user enable --now s002-labels
sudo tailscale serve --bg --https=5002 http://127.0.0.1:5002
```

`sudo tailscale serve --https=5002 off` takes the page off the tailnet again. The machine has other Tailscale entries: never run `tailscale serve reset`, and never use `tailscale funnel` for this page.

## Tests

`node --test` checks that the bytes the page sends are the ones the vendor library builds, and that the status of the first real S002 is read as the library reads it.

## Credits

The message layout and the reply reading are adapted from [ThermaLabel](https://github.com/kumodot/ThermaLabel) (MIT, see `LICENSE-ThermaLabel.txt`).
