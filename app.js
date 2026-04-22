// ---- LocalStorage helpers ----
const DB = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
};

// Seed sample rides
function seedRides() {
  if (!DB.get('rides')) {
    DB.set('rides', [
      { id: 1, from: 'Delhi', to: 'Jaipur', date: '2026-05-01', time: '08:00', seats: 3, price: 600, driver: 'Rohit Sharma', car: 'Honda City' },
      { id: 2, from: 'Mumbai', to: 'Pune', date: '2026-05-02', time: '07:30', seats: 2, price: 350, driver: 'Priya Mehta', car: 'Hyundai Creta' },
      { id: 3, from: 'Bangalore', to: 'Chennai', date: '2026-05-03', time: '06:00', seats: 4, price: 800, driver: 'Anil Kumar', car: 'Maruti Swift' },
      { id: 4, from: 'Hyderabad', to: 'Bangalore', date: '2026-05-04', time: '09:00', seats: 3, price: 700, driver: 'Sneha Reddy', car: 'Toyota Innova' }
    ]);
  }
  if (!DB.get('bookings')) DB.set('bookings', []);
  if (!DB.get('users')) DB.set('users', []);
}
seedRides();

// ---- Auth ----
function currentUser() { return DB.get('currentUser', null); }
function requireAuth() {
  if (!currentUser()) { alert('Please login first'); window.location.href = 'login.html'; }
}

// ---- Home page ----
const searchForm = document.getElementById('searchForm');
if (searchForm) {
  searchForm.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(searchForm);
    const params = new URLSearchParams({ from: fd.get('from'), to: fd.get('to'), date: fd.get('date') });
    window.location.href = 'search.html?' + params.toString();
  });
}

// Popular routes
const routesGrid = document.getElementById('routesGrid');
if (routesGrid) {
  const popular = [
    { from: 'Delhi', to: 'Jaipur', price: 600 },
    { from: 'Mumbai', to: 'Pune', price: 350 },
    { from: 'Bangalore', to: 'Chennai', price: 800 }
  ];
  routesGrid.innerHTML = popular.map(r => `
    <div class="card">
      <h3>${r.from} → ${r.to}</h3>
      <p style="color:var(--muted);margin:.5rem 0">From ₹${r.price}</p>
      <a href="search.html?from=${r.from}&to=${r.to}" class="btn btn-primary btn-sm">View Rides</a>
    </div>
  `).join('');
}

// ---- Login / Signup ----
const authForm = document.getElementById('authForm');
if (authForm) {
  let isLogin = true;
  const toggle = document.getElementById('toggleMode');
  const title = document.getElementById('authTitle');
  const nameGroup = document.getElementById('nameGroup');
  const submitBtn = document.getElementById('authSubmit');

  toggle.addEventListener('click', e => {
    e.preventDefault();
    isLogin = !isLogin;
    title.textContent = isLogin ? 'Login' : 'Sign Up';
    submitBtn.textContent = isLogin ? 'Login' : 'Create account';
    nameGroup.style.display = isLogin ? 'none' : 'block';
    toggle.textContent = isLogin ? 'Sign up' : 'Login';
    document.getElementById('toggleText').textContent = isLogin ? "Don't have an account?" : 'Already have an account?';
  });

  authForm.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(authForm);
    const email = fd.get('email'), password = fd.get('password'), name = fd.get('name');
    const users = DB.get('users', []);
    if (isLogin) {
      const u = users.find(u => u.email === email && u.password === password);
      if (!u) return alert('Invalid credentials');
      DB.set('currentUser', u);
      window.location.href = 'dashboard.html';
    } else {
      if (users.find(u => u.email === email)) return alert('Email already registered');
      const u = { id: Date.now(), name, email, password, phone: '' };
      users.push(u); DB.set('users', users); DB.set('currentUser', u);
      window.location.href = 'dashboard.html';
    }
  });
}

// ---- Offer Ride ----
const offerForm = document.getElementById('offerForm');
if (offerForm) {
  requireAuth();
  offerForm.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(offerForm);
    const rides = DB.get('rides', []);
    const u = currentUser();
    rides.push({
      id: Date.now(),
      from: fd.get('from'), to: fd.get('to'),
      date: fd.get('date'), time: fd.get('time'),
      seats: +fd.get('seats'), price: +fd.get('price'),
      driver: u.name, car: fd.get('car'), driverId: u.id
    });
    DB.set('rides', rides);
    alert('Ride published!');
    window.location.href = 'dashboard.html';
  });
}

// ---- Search ----
const resultsList = document.getElementById('resultsList');
if (resultsList) {
  const params = new URLSearchParams(location.search);
  const from = (params.get('from') || '').toLowerCase();
  const to = (params.get('to') || '').toLowerCase();
  const date = params.get('date') || '';
  document.getElementById('fromInput').value = params.get('from') || '';
  document.getElementById('toInput').value = params.get('to') || '';
  if (date) document.getElementById('dateInput').value = date;

  function render() {
    let rides = DB.get('rides', []);
    if (from) rides = rides.filter(r => r.from.toLowerCase().includes(from));
    if (to) rides = rides.filter(r => r.to.toLowerCase().includes(to));
    if (date) rides = rides.filter(r => r.date === date);
    rides = rides.filter(r => r.seats > 0);
    if (!rides.length) { resultsList.innerHTML = '<div class="empty"><h3>No rides found</h3><p>Try a different route or date.</p></div>'; return; }
    resultsList.innerHTML = rides.map(r => `
      <div class="ride-card">
        <div>
          <div class="ride-route">${r.from} → ${r.to}</div>
          <div class="ride-meta">
            <span>📅 ${r.date} ${r.time}</span>
            <span>👤 ${r.driver}</span>
            <span>🚗 ${r.car}</span>
            <span>💺 ${r.seats} seats</span>
          </div>
        </div>
        <div>
          <div class="ride-price">₹${r.price}<small>per seat</small></div>
          <button class="btn btn-primary btn-sm mt-2" onclick="bookRide(${r.id})">Book Now</button>
        </div>
      </div>
    `).join('');
  }
  render();

  document.getElementById('searchAgain').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const p = new URLSearchParams({ from: fd.get('from'), to: fd.get('to'), date: fd.get('date') });
    location.search = p.toString();
  });
}

// ---- Booking ----
function bookRide(rideId) {
  if (!currentUser()) { alert('Please login to book'); window.location.href = 'login.html'; return; }
  const rides = DB.get('rides', []);
  const ride = rides.find(r => r.id === rideId);
  if (!ride || ride.seats < 1) return alert('No seats available');
  ride.seats -= 1;
  DB.set('rides', rides);
  const bookings = DB.get('bookings', []);
  bookings.push({ id: Date.now(), rideId, userId: currentUser().id, ride: { ...ride, seats: 1 }, date: new Date().toISOString() });
  DB.set('bookings', bookings);
  alert('Booking confirmed! 🎉');
  window.location.href = 'dashboard.html';
}

// ---- Dashboard ----
const dashRides = document.getElementById('dashRides');
const dashBookings = document.getElementById('dashBookings');
if (dashRides && dashBookings) {
  requireAuth();
  const u = currentUser();
  document.getElementById('userName').textContent = u.name;
  const myRides = DB.get('rides', []).filter(r => r.driverId === u.id);
  const myBookings = DB.get('bookings', []).filter(b => b.userId === u.id);

  dashRides.innerHTML = myRides.length ? myRides.map(r => `
    <div class="ride-card"><div><div class="ride-route">${r.from} → ${r.to}</div>
    <div class="ride-meta"><span>📅 ${r.date} ${r.time}</span><span>💺 ${r.seats} left</span></div></div>
    <div class="ride-price">₹${r.price}</div></div>`).join('') : '<div class="empty">No rides offered yet. <a href="offer.html" style="color:var(--primary)">Offer one</a></div>';

  dashBookings.innerHTML = myBookings.length ? myBookings.map(b => `
    <div class="ride-card"><div><div class="ride-route">${b.ride.from} → ${b.ride.to}</div>
    <div class="ride-meta"><span>📅 ${b.ride.date} ${b.ride.time}</span><span>👤 ${b.ride.driver}</span></div></div>
    <div class="ride-price">₹${b.ride.price}</div></div>`).join('') : '<div class="empty">No bookings yet. <a href="search.html" style="color:var(--primary)">Find a ride</a></div>';
}

// ---- Logout link in nav (auto if logged in) ----
document.querySelectorAll('.nav-links').forEach(nav => {
  const u = currentUser();
  if (u) {
    nav.innerHTML = `
      <a href="search.html">Search</a>
      <a href="offer.html">Offer</a>
      <a href="dashboard.html">Dashboard</a>
      <a href="#" id="logoutBtn" class="btn btn-primary btn-sm">Logout (${u.name.split(' ')[0]})</a>`;
    document.getElementById('logoutBtn').addEventListener('click', e => {
      e.preventDefault(); localStorage.removeItem('currentUser'); location.href = 'index.html';
    });
  }
});
