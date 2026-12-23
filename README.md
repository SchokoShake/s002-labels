# s002-labels

An own label app for the ORGSTA S002 mini sticker printer, to replace the vendor's "Snap & Tag" app.

So far it holds one page, the **printer test**: the first experiment on a real S002. Nothing about the S002 is proven on hardware yet. Its message format was read out of the vendor's Android app and matches the sibling Vretti TP6-S, whose format is public ([ThermaLabel's protocol description](https://github.com/kumodot/ThermaLabel/blob/main/docs/PROTOCOL_TP6S.md)).

## The printer test

Open **https://pop-os.tail55a2be.ts.net:5002/** inside the tailnet, in Chrome on a laptop or an Android phone. On an iPhone use the free Bluefy browser; Safari cannot use Bluetooth from a web page.

The page walks through three steps and says for each what a good result looks like and what to try if it fails:

1. Find the printer and list the Bluetooth services it offers.
2. Send the status question and show the reply.
3. Print the test bar.

Plan B on the same page does steps 2 and 3 over Bluetooth serial. The log at the bottom records every byte sent and received and can be copied.

The Bluetooth connection is made by the browser on the device that opens the page, not by the machine that serves it.

## What the page sends

Only five commands with fixed contents, built in `web/s002.js`: status question, speed, darkness, picture rows, feed. There is no field for free bytes, on purpose: the vendor library also knows firmware-update commands, and nothing in this project may send them.

Unlike the vendor app, the page asks nothing at connect (the app asks for a token, the serial number and the firmware version). If the printer stays silent, that is the first difference to look at.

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

`node --test` checks that the bytes the page sends are the investigated ones.

## Credits

The message layout and the reply reading are adapted from [ThermaLabel](https://github.com/kumodot/ThermaLabel) (MIT, see `LICENSE-ThermaLabel.txt`).
