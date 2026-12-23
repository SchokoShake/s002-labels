# s002-labels

An own label app for the ORGSTA S002 mini sticker printer, to replace the vendor's "Snap & Tag" app.

So far it holds one page, the **printer test**. Its message format was read out of the vendor's Android app and matches the sibling Vretti TP6-S, whose format is public ([ThermaLabel's protocol description](https://github.com/kumodot/ThermaLabel/blob/main/docs/PROTOCOL_TP6S.md)).

Proven on a real S002 so far: it is found over Bluetooth Low Energy, offers service FF00 with FF01, FF02 and FF03, and in the first test sent its status every five seconds in the known format. Nothing has printed yet: the first attempt over Low Energy moved no paper, and in the second the printer sent no message at all. The vendor's Android app talks to the S002 over Bluetooth serial instead, without pairing, which a web page cannot do; Android's settings do not pair the S002, so from the phone the page has Low Energy only. [docs/vendor-app.md](docs/vendor-app.md) has what the app sends, byte for byte, and how both attempts differed.

## The printer test

Open **https://pop-os.tail55a2be.ts.net:5002/** inside the tailnet, in Chrome on a laptop or an Android phone. On an iPhone use the free Bluefy browser; Safari cannot use Bluetooth from a web page.

The page walks through four steps and says for each what a good result looks like and what to try if it fails:

1. Find the printer, list everything its Bluetooth services hold, and say whether the printer talks.
2. Ask the questions the vendor app asks at connect, in both ways of writing, and report which way the printer answers.
3. Feed paper only.
4. Print the test bar.

The log at the bottom records every byte sent and received, with its meaning in words, and can be copied. Plan B on the same page does steps 2 to 4 over Bluetooth serial, for a computer whose Bluetooth settings pair the S002.

If nothing prints, the page asks for two recordings and gives the steps: screenshots from the nRF Connect app, which lists every service of the printer, and Android's Bluetooth log of the vendor app printing one label. The log arrives as a bug-report zip. Sent with the Tailscale app to this machine, it is fetched with `sudo tailscale file get ~/Downloads`. Inside the zip the recording is `FS/data/misc/bluetooth/logs/btsnoop_hci.log` on most phones; `btmon -r btsnoop_hci.log` reads it.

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
