# Meme Overlay 🎞️

[Русский](../README.md) · **English**

A transparent window on top of your presentation. Tap a GIF on your phone and it appears on your computer screen over the slides, then disappears on its own.

## Getting started (Mac and Windows)

1. Install Node.js LTS from https://nodejs.org
2. Open a terminal in this folder and run:
   ```
   npm install
   npm start
   ```
3. A window with a QR code appears. Scan it with your phone's camera and the remote opens in the browser. The phone and the computer must be on the same Wi‑Fi network.
   - Tip: on iPhone, tap "Share → Add to Home Screen" and the remote opens like an app.
4. Start your presentation in full screen and tap GIFs on your phone.

The app lives in the tray (Windows) or the menu bar (Mac). From its icon you can show the QR code again, open the GIF folder, choose the **display** (for example, a projector), and quit.

## Interface language

The app and the remote are available in Russian and English. The language follows the system (on the phone, the phone's language). In the remote you can switch it with the **RU / EN** button at the top. To force the language of the desktop menu, start the app with `MEME_LANG=ru` or `MEME_LANG=en`.

## Where the GIFs go

The folder is `Documents/Meme Overlay`. Put `.gif`, `.webp`, `.png`, `.jpg` files there, as well as videos (`.mp4`, `.webm`, `.mov`). Videos can play with sound.
You can also upload files straight from your phone with the **＋** button in the remote.

## The remote

- **Duration:** 3/5/8/15 seconds or ∞ (a video plays to the end, an image stays until you press "Clear").
- **Size:** S / M / L / full screen.
- **Position:** center, random spot, or a corner.
- **Video sound** and **"Keep previous"** (so memes stack on top of each other).
- A big red **"Clear screen"** button.

## Presets ⭐

A preset is a ready-made button with a title, a GIF, an effect, a duration, a size, a position, and a sound setting. They are handy to prepare in advance, so during the talk you just tap them.

- Go to the **Presets** tab → **＋ New preset**: enter a title, pick a GIF and the settings. **▶ Test** shows the result on your computer screen right away, and **Save** stores the preset.
- **✎** on a tile opens the editor, where you can also delete the preset.
- Presets are stored on the computer in `Documents/Meme Overlay/presets.json`. They survive restarts and are available from any phone.
- If a preset's GIF is deleted from the folder, the tile shows a warning.

The **All GIFs** tab works as before: quickly show any GIF, with the settings at the top.

## Building a standalone app (.dmg / .exe)

```
npm run dist:mac   # on Mac → dist/Meme Overlay-1.0.0.dmg
npm run dist:win   # on Windows → dist/Meme Overlay Setup 1.0.0.exe
```
The app is not code-signed, so on first launch:
- **Mac:** right-click the app → "Open".
- **Windows:** "More info → Run anyway".

## Troubleshooting

- **The phone can't open the remote.** Windows will ask for a firewall permission: allow it for private networks. On Mac, accept "incoming connections". On guest or corporate Wi‑Fi, devices often can't see each other. In that case, turn on a hotspot on your phone and connect the laptop to it.
- **The GIF isn't visible over Keynote/PowerPoint on Mac.** Check that the right display is selected in the icon menu. In presenter mode the slides usually go to the second display.
- **Security.** The QR link contains a secret token: without it, other people on the Wi‑Fi can't show anything. The token is stored in `token.txt` in the app's settings folder. If you delete it, a new one is created on the next launch.
