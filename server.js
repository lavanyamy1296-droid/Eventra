const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const DB = path.join(DATA_DIR, "events.json");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const initial = {
  events: [
    { id: 1, title: "Design Futures Summit", category: "Technology", date: "2027-01-18", time: "10:00 AM", venue: "The Grand Forum, Bengaluru", price: 499, capacity: 180, booked: 124, image: "design", featured: true, description: "A full day of ideas, creative technology and conversations with the people shaping tomorrow." },
    { id: 2, title: "Indie Music Under Stars", category: "Music", date: "2027-01-22", time: "6:30 PM", venue: "Lakeside Amphitheatre, Bengaluru", price: 299, capacity: 250, booked: 191, image: "music", featured: true, description: "An open-air evening with emerging artists, acoustic sets and a beautiful sunset soundtrack." },
    { id: 3, title: "The Art of Slow Living", category: "Wellness", date: "2027-01-25", time: "8:00 AM", venue: "Greenhouse Studio, Bengaluru", price: 199, capacity: 80, booked: 43, image: "wellness", featured: false, description: "A gentle morning of mindful movement, journaling and practical ways to reset your routine." },
    { id: 4, title: "Startup Stories: Build & Scale", category: "Business", date: "2027-02-02", time: "11:00 AM", venue: "Launchpad Works, Bengaluru", price: 599, capacity: 140, booked: 98, image: "business", featured: false, description: "Honest founder stories and useful lessons on turning a small idea into a sustainable business." },
    { id: 5, title: "Weekend Clay Workshop", category: "Workshop", date: "2027-02-07", time: "2:00 PM", venue: "Studio Terra, Bengaluru", price: 349, capacity: 36, booked: 21, image: "workshop", featured: true, description: "Get your hands messy and make a small ceramic piece to take home. All materials included." },
    { id: 6, title: "Street Food Social", category: "Food", date: "2027-02-12", time: "5:00 PM", venue: "Urban Courtyard, Bengaluru", price: 149, capacity: 300, booked: 167, image: "food", featured: false, description: "A lively tasting trail featuring local favourites, new flavours and independent food makers." }
  ],
  bookings: []
};

if (!fs.existsSync(DB) || !fs.readFileSync(DB, "utf8").trim()) fs.writeFileSync(DB, JSON.stringify(initial, null, 2));

const read = () => JSON.parse(fs.readFileSync(DB, "utf8"));
const save = data => fs.writeFileSync(DB, JSON.stringify(data, null, 2));
const send = (res, code, data) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(data)); };
const parseBody = req => new Promise((resolve, reject) => {
  let raw = ""; req.on("data", chunk => raw += chunk);
  req.on("end", () => { try { resolve(JSON.parse(raw || "{}")); } catch (e) { reject(e); } });
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname.startsWith("/api/")) {
    try {
      const db = read();
      if (url.pathname === "/api/events" && req.method === "GET") {
        const q = (url.searchParams.get("q") || "").toLowerCase();
        const category = url.searchParams.get("category") || "All";
        let events = db.events.filter(e => (!q || `${e.title} ${e.venue} ${e.category}`.toLowerCase().includes(q)) && (category === "All" || e.category === category));
        return send(res, 200, events);
      }
      if (url.pathname === "/api/stats" && req.method === "GET") {
        return send(res, 200, {
          events: db.events.length,
          bookings: db.bookings.length,
          attendees: db.bookings.reduce((n, b) => n + b.quantity, 0),
          categories: [...new Set(db.events.map(e => e.category))].length
        });
      }
      if (url.pathname === "/api/bookings" && req.method === "GET") {
        return send(res, 200, db.bookings.slice().reverse());
      }
      if (url.pathname === "/api/bookings" && req.method === "POST") {
        const body = await parseBody(req);
        const event = db.events.find(e => e.id === Number(body.eventId));
        if (!event) return send(res, 404, { error: "Event not found." });
        const quantity = Math.max(1, Math.min(6, Number(body.quantity) || 1));
        if (!body.name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email || "")) {
          return send(res, 400, { error: "Enter your name and a valid email address." });
        }
        if (event.booked + quantity > event.capacity) return send(res, 400, { error: "Sorry, not enough seats are available." });
        const booking = { id: "EV" + Date.now().toString().slice(-7), eventId: event.id, eventTitle: event.title, name: body.name.trim(), email: body.email.trim(), quantity, total: quantity * event.price, createdAt: new Date().toISOString() };
        event.booked += quantity; db.bookings.push(booking); save(db);
        return send(res, 201, booking);
      }
      if (url.pathname === "/api/events" && req.method === "POST") {
        const body = await parseBody(req);
        if (!body.title?.trim() || !body.date || !body.category) return send(res, 400, { error: "Title, category and date are required." });
        const event = { id: Date.now(), title: body.title.trim(), category: body.category, date: body.date, time: body.time || "10:00 AM", venue: body.venue || "Venue to be announced", price: Math.max(0, Number(body.price) || 0), capacity: Math.max(1, Number(body.capacity) || 50), booked: 0, image: body.image || "design", featured: false, description: body.description || "A new event on Eventra." };
        db.events.unshift(event); save(db); return send(res, 201, event);
      }
      return send(res, 404, { error: "API route not found." });
    } catch (error) { return send(res, 400, { error: "Could not process request." }); }
  }

  const requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
  const file = path.resolve(PUBLIC, requested);
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end("Forbidden"); }
  const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".svg": "image/svg+xml" };
  fs.readFile(file, (err, content) => {
    if (err) { res.writeHead(404); return res.end("File not found"); }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }); res.end(content);
  });
});

server.listen(PORT, () => console.log(`Eventra is live at http://localhost:${PORT}`));
