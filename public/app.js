const $ = s => document.querySelector(s);
const grid = $("#eventGrid");
let activeCategory = "All", events = [], selectedEvent = null;

const symbols = { Technology:"✳", Music:"♫", Wellness:"☼", Business:"↗", Workshop:"✿", Food:"✦" };
const money = n => "₹" + Number(n).toLocaleString("en-IN");
const prettyDate = date => { const d = new Date(date + "T00:00:00"); return { day: d.getDate(), month: d.toLocaleString("en",{month:"short"}).toUpperCase() }; };

async function api(url, options={}) {
  const res = await fetch(url, { headers: { "Content-Type":"application/json" }, ...options });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
function renderEvents(list) {
  $("#resultCount").textContent = `${list.length} experience${list.length===1?"":"s"}`;
  if (!list.length) { grid.innerHTML = '<div class="empty-state">No events match that search. Try another category or keyword.</div>'; return; }
  grid.innerHTML = list.map(e => {
    const d = prettyDate(e.date);
    return `<article class="event-card">
      <div class="event-visual visual-${e.image || "design"}"><span class="visual-symbol">${symbols[e.category] || "✳"}</span><span class="event-tag">${e.category.toUpperCase()}</span><span class="event-date"><b>${d.day}</b>${d.month}</span></div>
      <div class="event-info"><h3>${escapeHtml(e.title)}</h3><div class="event-meta"><span>⌖ &nbsp;${escapeHtml(e.venue)}</span><span>◷ &nbsp;${escapeHtml(e.time)} &nbsp; · &nbsp; ${Math.max(0,e.capacity-e.booked)} spots left</span></div>
      <div class="event-bottom"><span class="price">${money(e.price)} <small>/ person</small></span><button class="book-btn" data-book="${e.id}">Get tickets ↗</button></div></div></article>`;
  }).join("");
}
function escapeHtml(s="") { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
async function loadEvents() {
  const params = new URLSearchParams({ q: $("#searchInput").value, category: activeCategory });
  events = await api("/api/events?" + params);
  renderEvents(events);
}
async function loadStats() {
  const s = await api("/api/stats");
  $("#statEvents").textContent = String(s.events).padStart(2,"0");
  $("#statBookings").textContent = String(s.bookings).padStart(2,"0");
  $("#statAttendees").textContent = String(s.attendees).padStart(2,"0");
}
async function loadBookings() {
  const list = await api("/api/bookings");
  $("#bookingList").innerHTML = list.length ? list.map(b => `<div class="booking-item"><div><b>${escapeHtml(b.eventTitle)}</b><small>${escapeHtml(b.name)} · ${b.quantity} ticket(s) · ${money(b.total)}</small></div><span class="booking-code">${b.id}</span></div>`).join("") : '<p class="empty">No tickets yet. Find an event and make a plan.</p>';
}
function showToast(message) { const t=$("#toast"); t.textContent=message; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2800); }
function openModal(id) { $("#"+id).classList.remove("hidden"); }
function closeModals() { document.querySelectorAll(".modal").forEach(m=>m.classList.add("hidden")); }

$("#categories").addEventListener("click", e => {
  const btn = e.target.closest("[data-category]"); if (!btn) return;
  activeCategory = btn.dataset.category;
  document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("active", c===btn));
  loadEvents().catch(err=>showToast(err.message));
});
let searchTimer;
$("#searchInput").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadEvents().catch(err=>showToast(err.message)),220);});
grid.addEventListener("click", e => {
  const btn=e.target.closest("[data-book]"); if(!btn)return;
  selectedEvent=events.find(x=>x.id===Number(btn.dataset.book));
  if(!selectedEvent)return;
  $("#bookingEventId").value=selectedEvent.id;
  $("#bookingEventName").textContent=selectedEvent.title+" · "+selectedEvent.date;
  $("#ticketQty").value="1"; updateTotal(); openModal("bookingModal");
});
function updateTotal(){ if(selectedEvent) $("#bookingTotal").textContent=money(selectedEvent.price*Number($("#ticketQty").value)); }
$("#ticketQty").addEventListener("change",updateTotal);
$("#bookingForm").addEventListener("submit",async e=>{
  e.preventDefault();
  try {
    const booking=await api("/api/bookings",{method:"POST",body:JSON.stringify({eventId:$("#bookingEventId").value,name:$("#guestName").value,email:$("#guestEmail").value,quantity:$("#ticketQty").value})});
    closeModals(); e.target.reset(); showToast("You're on the list! Booking "+booking.id);
    await Promise.all([loadEvents(),loadStats(),loadBookings()]);
    $("#bookings").scrollIntoView({behavior:"smooth"});
  } catch(err){showToast(err.message);}
});
function openHost(){openModal("hostModal");}
$("#hostBtn").addEventListener("click",openHost); $("#hostBtn2").addEventListener("click",openHost);
$("#hostForm").addEventListener("submit",async e=>{
  e.preventDefault();
  try {
    await api("/api/events",{method:"POST",body:JSON.stringify({title:$("#hostTitle").value,category:$("#hostCategory").value,date:$("#hostDate").value,venue:$("#hostVenue").value,price:$("#hostPrice").value,capacity:$("#hostCapacity").value,description:$("#hostDescription").value})});
    closeModals(); e.target.reset(); activeCategory="All"; document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("active",c.dataset.category==="All"));
    await Promise.all([loadEvents(),loadStats()]); showToast("Your event is now live on Eventra!");
  } catch(err){showToast(err.message);}
});
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closeModals));
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModals();}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModals();});
Promise.all([loadEvents(),loadStats(),loadBookings()]).catch(err=>showToast(err.message));
