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
- After that it asks Android for packets of 512 bytes (`requestMtu`; 240, 180, 23 if refused) and cuts its writes into pieces of what it got, minus 3. A web page cannot ask for a packet size, and Chrome on Android is reported to stay at the smallest, 20 usable bytes. A confirmed write longer than the packet, like the first test's 180 bytes, then travels as a "long write" in several steps, which simple Bluetooth chips may not pass on. So the page writes 20-byte pieces in both of its ways.
- It writes with `BluetoothGatt.writeCharacteristic` and the characteristic's default write type. Android's default for a characteristic that allows it, as FF02 does, is to write without waiting for a confirmation. The next piece goes when Android reports the last one written.
- The first thing it writes is the flow-control token question `64 80 ss 01 00 01 00 00 00 00 9b`. For the Q2 it asks again before each job and sends the job only after the printer's answer.

## Compared with the second test from this page

In the second test the printer sent nothing for 30 seconds: no status on FF01, no answer in any way of writing, and no `01 07` / `02 f0 00` on FF03 when the page began to listen there after six writes. A printer that sends nothing shows nothing about ways of writing, so that test settles none of them. Against the first test, in which the same printer sent its status every five seconds, two things differed:

1. **The way of listening.** The first page switched notifications on for FF01 and FF03 while it listed the services, one right after the other. The second switched on FF01 alone, after the list, as the vendor's Android code does. The chip's own messages on FF03 came in the first test and never in the second, so the chip may open its data channel only for a client that listens on FF03 from the start. Reading cannot prove that: no code for this chip was found.
2. **The printer was charging.** The app's code gives no hint that this matters: it stores the charging flag and never looks at it; only cover open, battery low, too hot and paper out stop a job. The manual has no rule against printing while charging. But it says the light blinks green while charging, so a printer that is switched off, or has switched itself off, looks the same on the cable as one that is on.

The page therefore listens the first test's way again and says in step 1 whether the printer talks. Its box "Listen on FF01 only" repeats the second test's way on the same printer minutes later, which tells the two causes apart.

## The third test from this page

The third test printed: the bar came out, and the feed moved paper. The page listened on FF01 and FF03 from the start and wrote to FF02 without confirmations, in pieces of at most 20 bytes. The printer answered the firmware version (43.45) and serial number questions, sent its status every five seconds, showed "printing" in it during the job, and took speed 85 and darkness 12. Confirmed writes longer than a packet were accepted and silently ignored. On FF03 the chip sent `01 nn`, the packets it still takes, and `02 f0 00`, its packet size of 240.

## How the designer sends a label

A label is hundreds of rows where the test bar was four, and the published notes on the sibling printer say it switches off when data comes too fast. So `web/pacing.js` writes one 20-byte piece per packet the chip allows on FF03, pauses 10 ms after each piece as the test page did, and waits when the allowance is used up. After a second without allowance it writes anyway, unless the status names what stops a job (cover open, battery low, too hot, paper out): then it waits for the printer. A message is never cut off: cancelling ends after the message on its way and feeds.

Not seen on the printer yet: a job longer than the bar, and whether `01 nn` adds to the allowance or replaces it. The page adds, as ThermaLabel's driver for the sibling printer does. The pause can be shortened in the designer's printer settings.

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
