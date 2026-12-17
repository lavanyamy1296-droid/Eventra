# Eventra — Event Discovery & Booking Platform

Eventra is a responsive full-stack event discovery and booking demo built with **Node.js core modules**, HTML, CSS and vanilla JavaScript. It does not require third-party npm packages.

## Features
- Browse curated events with category filters and live keyword search
- View remaining capacity and ticket prices
- Book 1–6 tickets with basic name/email validation
- Persistent bookings and seat counts stored in JSON
- Host and publish new events through the UI
- Dashboard stats and a personal ticket list
- Responsive layout for desktop and mobile

## Run locally
1. Install Node.js (18+ recommended).
2. Open this folder in VS Code.
3. Open the terminal in the project root.
4. Run:

```powershell
npm.cmd start
```

5. Visit **http://localhost:3000**

No `npm install` is required.

## Project structure

```text
Eventra-FullStack/
├── data/
│   └── events.json       # created automatically on first run
├── public/
│   ├── app.js
│   ├── index.html
│   └── style.css
├── package.json
├── server.js
└── README.md
```

## API routes
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/events` | List events; supports `q` and `category` query parameters |
| GET | `/api/stats` | Dashboard statistics |
| GET | `/api/bookings` | List bookings |
| POST | `/api/bookings` | Create a booking |
| POST | `/api/events` | Publish a new event |

## Notes
This is a portfolio/demo application. It does not process real payments, send email confirmations, or authenticate host accounts. Data is stored locally in `data/events.json`.
