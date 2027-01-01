# What the vendor app sends to the S002

Read out of the vendor's Android app "Snap & Tag" (`com.xinye.snaptag`, the zip on ORGSTA's S002 support page, sha256 `2ef13411…b4b7c7`): the Java code decompiled with jadx 1.5.7, and its print library `lib/arm64-v8a/libykDataPacket.so` (sha256 `ce5eb0c1…180c25e`) run in the Unicorn emulator with stand-ins for libc. The bytes below are what the library's own functions returned (`pkgGetFirmwareVersion`, `pkgGetSerialNumber`, `pkgGetBleTokenBytes`, `pkgSepImgWithType("S002", …)`), not a reading of the disassembly. Nothing here was tried on a printer.

## From connect to the end of one page

| Step | What the app does | Where |
|---|---|---|
| 0 | Finds the printer with a Low Energy scan, by the name `S002` or a known address. | `SnBlueToothUtils` (`BluetoothLeScanner.startScan`) |
| 1 | Opens a classic Bluetooth serial connection to that address: `createInsecureRfcommSocketToServiceRecord` with the Serial Port id `00001101-…`. No pairing, no Low Energy. | `SnPrinterManager.ConnectSppRunnable`; the S002 entry in `SnPrinterConstants.PrinterType` has connection type 0 |
| 2 | 100 ms later asks for the firmware version: `64 11 01 00 00 00 00 00 00 9b`. The printer answers with command `F1`. | `SnPrinterManager.o000OOo`, `SnPrinterCus.getPrinterVersionInfo` |
| 3 | 200 ms after connecting asks for the serial number: `64 12 02 00 00 00 00 00 00 9b`. The printer answers with command `F2`. | same, `getPrinterSn` |
| 4 | Per page, one write of the whole job: speed `64 0a 03 01 00 55 …`, darkness `64 09 04 01 00 0c …` (7, 12 or 15), the picture as `64 00 ss 20 01` + 288 bytes per 4 rows, feed `64 02 ss 02 00 c8 00 …`. | `SnPrinterS002.getPrintData`, `PrintRunnable` |

Every message ends in `00 00 00 00 9b`; `ss` is the running counter. There is no start or end message around a job: first page, last page and the cut option change no byte. The app never sends the status question (`10`); nothing in it calls that function.

The picture is 576 dots per row. The app's page is 554 dots wide; the library puts it at the left end of the row and moves it by the app's shift (−0.5 mm on 57 mm paper: 6 dots to the right), so a full-width row from the app is `03 ff … ff 00 00`. The test bar fills all 576 dots instead.

## Paper width

The S002 does not report the width or kind of its paper, so nothing can be read to centre a label:

- The status (last section) has no field for it. Its one flag about paper beside "paper out", "valid paper", is not set in the status of the real S002, which prints all the same.
- The library has a paper question (`getPaperTypeCommand`, command `72`) for models that read a tag on the roll. The app does not ask it of the S002.
- The app's own table has one paper for the S002, 57 mm. The manual has the user set the paper guide by hand: "0" for rolls up to 53 mm, "Max" for wider ones, 57 mm at most.

What the app does have is a shift per paper. Its 554-dot page begins at dot 6 on 57 mm paper (−0.5 mm) and at dot 15 on 53 mm (−1.25 mm, in the code but not offered for the S002), which puts its middle at dot 283 or 292 of 576. The designer moves a label by −5 or +4 dots to the same middle when the user picks the roll. It is a first position only. On the owner's printer the paper's middle lies elsewhere, measured in two photographs of 2026-12-30:

- The four test strips were printed at position 0. The paper's middle was about 16 dots (1.3 mm) left of the print head's, so the prints sat to the right.
- Two calibration strips had been printed at −12 dots, a position set by hand: the ruler's left end is cut off exactly at its −23 mm mark. There the paper's middle was 1 to 3 dots from the 0, so labels sit in the middle.

Both give the same place, 10 dots left of the app's for 57 mm and 19 left of its for 53 mm. The label is about 53 mm wide and its backing 56, so this is most likely the 57 mm roll.

## Serial without pairing, and why a web page cannot do it

The app never pairs: its printer code calls neither `createBond` nor `getBondedDevices`. The insecure serial socket of step 1 needs no pairing, only the address, which the Low Energy scan gives.

A web page has no such call. Web Serial offers a port only for a device the system has already paired (Chrome's own words: "We only support connecting to devices that are already paired with the system"), and Web Bluetooth is Low Energy only. Android's Bluetooth settings do not pair the S002 (tried on the phone, 2026-12-23), so its serial chooser stays empty. In a browser on Android the S002 can be reached over Low Energy only. The serial channel stays open to native code: an Android app, or a program on a computer that opens the socket directly.

## Compared with the first test from this page

The job bytes the page sent were the library's bytes, apart from the counter. The differences, earliest first:

1. **The channel.** The page wrote to Low Energy characteristic FF02. The Android app never uses Low Energy with the S002.
2. **The first message.** The page asked the status question, which the app never asks, so the silence that followed proves nothing. The app asks for firmware version and serial number.
3. **The way of writing.** The page glued speed, darkness, picture and feed into one stream and wrote it as a 180-byte and a 151-byte write, each waiting for the printer's confirmation. So the feed message never travelled alone, and "even the feed moved no paper" says nothing about short writes.

## The vendor's Low Energy code

The same app drives another model (Q2) over Low Energy, with code that is not specific to that model (`YKBleManager`, `YkBleDataSplitManager`). The whole app knows three Low Energy services: FF00 (write FF02, notify FF01), FFF0 (write FFF5, notify FFF6) and FFFF (Wi-Fi setup of other models). FF03 and FF10 appear nowhere in it. It differs from the page's first test in four ways:

- It listens on FF01 only, never on FF03.
- After that it asks Android for packets of 512 bytes (`requestMtu`; 240, 180, 23 if refused) and cuts its writes into pieces of what it got, minus 3. A web page cannot do that. Chrome on Android asks for 517 bytes by itself when it connects (`ChromeBluetoothDevice.java`), but no browser tells the page what it got: a longer write without confirmation is cut off silently, and a longer confirmed one travels as a "long write" in several steps, which simple Bluetooth chips may not pass on. So the pages try a large packet with questions before they use one.
- It writes with `BluetoothGatt.writeCharacteristic` and the characteristic's default write type. Android's default for a characteristic that allows it, as FF02 does, is to write without waiting for a confirmation. The next piece goes when Android reports the last one written.
- The first thing it writes is the flow-control token question `64 80 ss 01 00 01 00 00 00 00 9b`. For the Q2 it asks again before each job and sends the job only after the printer's answer. The answer is a number of bytes; while less than a packet of it is left the app waits, without a limit, and a printer that never answered is sent the whole job at once (`YkBleDataSplitManager.sendCmdData`).

## Two FF00 services, and only one prints

The S002 offers FF00 twice, before and after FF10, with the same three characteristics in each. Only one of them is connected to the printer. The other accepts subscriptions and writes without an error, and nothing ever answers or prints. What shows it:

1. **Android.** The first two tests from this page wrote to the FF00 that Chrome lists last. Nothing printed and no question was answered; the second test listened there only as well and heard nothing for 30 seconds. Since the third test the page has used the one listed first, and it prints.
2. **iPad.** On Android, FF03 has a descriptor 2905 in the FF00 listed last and none in the other. In Bluefy 3.9.3 on an iPad, FF03 has it in both: whichever FF00 the page takes, Bluefy reaches the one that never prints. Questions and a whole label written to both on 2027-01-01 brought no answer and no print, as in the second test.

Bluefy's source is closed. That it finds a characteristic by the ids of its service and itself, which are the same for both, is a guess that fits; WebBLE and polyble do so in their source. A page cannot change it.

Both pages therefore listen and ask on each FF00 and write to the one that talks. Where none does, the designer sends no label.

[Wand Browser](https://apps.apple.com/app/wand-browser/id6826445524) (free, iOS 18 or later) gives every service its own handle ([source](https://github.com/hito-dev/wand-browser)), so it keeps the two apart. It is made for the iPhone; whether it installs on an iPad was not tried. Both pages ran against its page script with a simulated printer; no label has been printed from it yet. The Safari extension [beacio](https://beacio.com), for iPhone and iPad, is closed and does not say what it does with two equal services.

## The third test from this page

The third test printed: the bar came out, and the feed moved paper. The page listened on FF01 and FF03 from the start and wrote to FF02 without confirmations, in pieces of at most 20 bytes. The printer answered the firmware version (43.45) and serial number questions, sent its status every five seconds, showed "printing" in it during the job, and took speed 85 and darkness 12. On FF03 the chip sent `01 nn`, the packets it still takes, and `02 f0 00`, its packet size of 240.

## The four strips: why the first labels were spotted

Printed in 20-byte pieces with a rest after each, whole labels came out slowly, with spotted black and with single lines missing. The bytes were not the reason: for a whole label they equal the library's (`test/messages.test.mjs`). On 2026-12-30 the owner printed one pattern of 240 rows in four ways:

| Strip | Sent | Came out |
|---|---|---|
| A | 20 bytes, then 10 ms of rest (12.7 s) | white gaps across the black, slanting lines broken into displaced pieces, all 20 thin lines there |
| B | 20 bytes, up to 6 kB/s | whole, but the slanting lines wavy, a hairline in the black, and only 84 % as long as C |
| C | 180 bytes, up to 6 kB/s | even, straight, full length: "really smooth" |
| D | as B, motor speed 50 | as B, with more hairlines, 89 % as long as C |

So **the paper stopped and started because data came too slowly**. No rows were lost: every line is there, only displaced. A slower motor does not help. B still starved the printer a little, which shows in the length: labels sent that way came out too short.

## How the designer sends a label

`web/pacing.js` sends a label the way strip C was sent: 180-byte packets, written without confirmation, at most 6 kB/s, and never more packets than the chip allows on FF03.

- **Size.** The chip announces 240 bytes; the phone may pass on less and does not say so. After connecting, the page fills one 180-byte packet with questions. If the last one is answered, 180 is used, otherwise 20. 240 is not tried: an iPhone cuts off after 182 bytes, in the middle of a question, and the printer could then take what follows for a message of several thousand bytes. At 6 kB/s it would be no faster.
- **Allowance.** The vendor's app never listens on FF03 (its own allowance is the token above, which the S002 has not been seen to answer), so the meaning of `01 nn` is not proven. The S002 says 7 after connecting and 5 again and again during a job. Either five packets were handed on since the last time, as on the sibling, or there is room for five now. The page takes the first reading until the numbers add up to more packets than it has written, which only the second allows. Either way a job waits while nothing is allowed and is never sent on blindly. The line about a job in the log has the packets and the reports: about five packets to a report prove the first reading, one to a report the second.
- **Rate.** ThermaLabel limits the rate on the sibling as well as following its allowance, because bursts made it switch itself off in the middle of a job (its `docs/TRANSFER_NOTES.md`). So the 6 kB/s of strip C stay as the upper limit: 6 s for a 40 mm label, 30 s for 200 mm. After a hiccup a job catches up by at most seven packets, the number the chip takes at once.
- **A printer that stops.** When the status names a reason (cover open, battery low, too hot, paper out), the job waits until the printer goes on. Without a reason it fails after 15 seconds, three status messages, and the page disconnects, because the printer holds half a message.
- **Cancelling** ends after the message on its way and feeds.

"Careful" in the printer settings sends as strip A did, for a printer that does not stand the large packets. What is proven is a strip of 2 cm; whole labels sent this way are only simulated.

## Messages from the printer

All carry a checksum in the four bytes before `9b`: `0x12345678` plus the sum of all bytes before it plus `0x9b`.

| Command | Data | Meaning to the library |
|---|---|---|
| `FF`, `80`, `81` | 8 bytes (7 on older models) | Status. Bytes 0–1: battery voltage reading, signed; volts = reading × 3340 × 280 / 409600 / 1000. Bytes 2–3: flags, bit 0 switched on, 1 Bluetooth connected, 2 charging, 3 printing, 4 paused, 5 USB busy, 6 Bluetooth busy, 7 motor out of step, 8 cover open, 9 battery low, 10 too hot, 11 paper out, 12 allowed to print, 13 valid paper, 14 updating firmware, 15 USB connected. Byte 4: darkness setting. Byte 5: auto-off setting. Byte 6: speed setting. Byte 7: battery percent. |
| `F1` | 2 or 5 bytes | Firmware version: `%02d.%02d` of bytes 1, 0, or `%02X%02X.%02X%02X.%02X` of bytes 4…0 |
| `F2` | text | Serial number |
| `8F` | `01` + 4 bytes | Flow control: room for that many bytes |
| `F9` | `40 00` + 4 bytes | Flow control: that many more bytes of room |
| `F9` | `40 01 00 00 00 00` | The printer asks to be disconnected |
| `F9` | `03` + 1 byte | Print task event |
| `FE` | 1 byte | Firmware update state |

The layout is the same for every model. The first real S002 sent `28 07 03 10 09 03 55 0b` every five seconds: switched on, Bluetooth connected, allowed to print, not low on battery, darkness 9, auto-off 3, speed 85, battery 11 %, voltage reading 1832 (4.18 V by the formula, which would be a full cell; the two readings disagree and which one the S002 means is open).

## What reading could not settle

Whether the S002 carries out print commands that arrive over Low Energy at all, and in which way they must be written. The iPhone app must use Low Energy, but its code was not read. The third test answered both on the printer.

Should the printer talk but stay deaf to a page again, two recordings narrow it down; the test page has the steps for both:

- **nRF Connect** lists every Low Energy service of the printer. A web page sees only services it asks for by name, and FF10 shows it no characteristics. A service the page never saw would be the place to look next.
- **Android's Bluetooth log of the vendor app printing one label** shows the serial conversation: it proves or corrects the bytes in this file and shows the printer's answers. It cannot show a Low Energy job, because the Android app sends none to the S002.
