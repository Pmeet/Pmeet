# AirBridge — an AirDrop substitute for Windows ↔ iPhone

Status: **plan only, awaiting approval** — no code yet.

## 1. The hard truth about "real" AirDrop

Real AirDrop needs three things a Windows PC can't provide:

| AirDrop needs | Why Windows can't do it |
| --- | --- |
| **AWDL** (Apple Wireless Direct Link), Apple's proprietary peer-to-peer Wi-Fi | Windows Wi-Fi drivers have no AWDL. The open-source version (OWL, used by OpenDrop) only runs on **Linux** with a Wi-Fi adapter that supports monitor mode + frame injection. |
| **BLE advertisements** in Apple's format so the iPhone shows the PC in the AirDrop sheet | Possible from Windows, but pointless without AWDL. |
| **TLS + Apple-signed identity records** for "Contacts Only" mode | Only Apple devices get those. Non-Apple receivers only work with **"Everyone for 10 minutes"**. |

So making the PC appear *inside the iPhone's real AirDrop sheet* is not realistic on
plain Windows. Google did ship AirDrop interop on Pixel 10 (late 2025), but that relies
on phone Wi-Fi hardware/firmware Windows PCs don't expose. I don't know whether the
EU DMA interoperability rules will give third parties an official hook on Windows, or when.

**Conclusion:** build something that *feels* like AirDrop instead — same LAN, one tap
from the iPhone Share Sheet, no cables, no cloud, no account.

## 2. Options considered

| Option | iPhone side | Effort | UX | Verdict |
| --- | --- | --- | --- | --- |
| **A. PC app + Safari page + iOS Shortcut** | Nothing to install (Shortcut is free, built-in) | Low–Med | "Send to PC" in Share Sheet, very close to AirDrop | **Recommended — build first** |
| B. Native iOS app with Share Extension | Needs Xcode + Apple Developer account ($99/yr) or re-sign every 7 days | High | Best | Optional phase 3 |
| C. Real AirDrop via OpenDrop/OWL | Real AirDrop sheet | Very high, fragile | Real AirDrop, "Everyone" mode only | Research spike only; needs Linux (not WSL2-friendly) + specific USB Wi-Fi dongle |

## 3. Recommended design (Option A)

```
 iPhone                                   Windows PC (same Wi-Fi)
 ┌───────────────────────┐   HTTPS/HTTP   ┌────────────────────────────────┐
 │ Share Sheet →          │ ─────────────▶ │ AirBridge.exe (tray app)        │
 │  "Send to PC" Shortcut │   POST /upload │  • HTTP server (LAN only)       │
 │                        │                │  • mDNS: airbridge.local        │
 │ Safari: airbridge.local│ ◀───────────── │  • saves to Downloads\AirBridge │
 │  (upload + download)   │  GET /files    │  • toast notification + open    │
 └───────────────────────┘   SSE /events   │  • right-click "Send to iPhone" │
                                           └────────────────────────────────┘
```

### iPhone → PC
1. **Share Sheet Shortcut "Send to PC"** — accepts photos, videos, files, links, text;
   POSTs them to the PC. Shows up in the Share Sheet like AirDrop.
2. **Safari page** (`http://<pc>.local:PORT`) — fallback drag-and-pick upload, multiple files,
   progress bar.
3. PC shows a Windows toast: "3 photos received from iPhone" → click opens folder.

### PC → iPhone
1. Right-click any file in Explorer → **"Send to iPhone"** (shell context menu), or drag onto
   the tray window.
2. The file is queued; the open Safari page gets it instantly via Server-Sent Events and
   offers **Save to Files / Save to Photos**. A second Shortcut "Get from PC" can pull the
   latest item without opening Safari.
3. Clipboard sync bonus: send copied text/links both ways.

### Pairing & security
- First run shows a **QR code**; scanning it on the iPhone opens the page with a pairing
  token and installs the Shortcut (via iCloud shortcut link with the PC address pre-filled).
- Every request needs that token; server binds only to the private LAN interface.
- Optional HTTPS with a self-signed cert (Safari warns once); HTTP+token by default since
  traffic never leaves the LAN.
- Windows Firewall rule added by the installer for "Private" networks only.
- iPhone will ask for **Local Network** permission the first time — expected.

### Tech stack
- **Go** single `.exe` (no runtime to install, cross-compiles from CI):
  `net/http`, `grandcat/zeroconf` (mDNS), `getlantern/systray`, `skip2/go-qrcode`,
  Windows toast notifications.
- Web UI: plain HTML/JS embedded in the binary (`embed`), mobile-first.
- Explorer "Send to iPhone": registry entry under `HKCU\Software\Classes\*\shell` (no admin).
- GitHub Actions builds `AirBridge.exe` on every push.

> Note: this repo currently holds the Paisa Radar app. AirBridge lives in its own
> `airbridge/` folder so the two don't mix; it can be moved to its own repo any time.

## 4. Milestones

| # | Deliverable | Done when |
| --- | --- | --- |
| M1 | Go server: `/upload`, `/files`, `/events`, token auth, saves to Downloads | Upload from iPhone Safari lands on PC |
| M2 | Mobile web UI + QR pairing page | Scan QR → page opens paired |
| M3 | iOS Shortcuts ("Send to PC", "Get from PC") + setup guide | Share Sheet → PC in ≤2 taps |
| M4 | Tray app, toasts, mDNS `airbridge.local`, firewall rule | Runs at login, no console window |
| M5 | Explorer "Send to iPhone" + clipboard sync | Right-click file → appears on phone |
| M6 | CI build + installer/zip release | Download one `.exe` and go |
| (opt) | Native iOS Share Extension | — |
| (opt) | OpenDrop/OWL research spike on Linux | — |

## 5. Known limitations
- Both devices must be on the **same Wi-Fi/LAN** (or PC hotspot). Guest/office Wi-Fi with
  client isolation will block it.
- Not inside the real AirDrop sheet — it's a Share Sheet Shortcut instead.
- Large videos: limited by Wi-Fi speed (typically 20–60 MB/s on 5 GHz), no AWDL direct link.
- I can build and unit-test here (Linux), but the Windows tray/Explorer/toast parts and the
  iPhone side need you to test on your devices.
