/**
 * Calendar Scheduler — Core Logic
 * Credit: lautandigital.id
 * © 2026 lautandigital.id — All rights reserved
 */

const STORAGE_KEY = 'ld_calendar_events';
const COLOR_MAP = {
  indigo: '#4f46e5',
  cyan:   '#0891b2',
  green:  '#059669',
  amber:  '#d97706',
  red:    '#dc2626',
};

/* ── State ── */
let currentDate   = new Date();
let selectedColor = 'indigo';
let events        = loadEvents();

/* ── DOM refs ── */
const monthLabel   = document.getElementById('month-label');
const daysGrid     = document.getElementById('days-grid');
const prevBtn      = document.getElementById('btn-prev');
const nextBtn      = document.getElementById('btn-next');
const todayBtn     = document.getElementById('btn-today');
const addBtn       = document.getElementById('btn-add');
const inputTitle   = document.getElementById('input-title');
const inputDate    = document.getElementById('input-date');
const inputTime    = document.getElementById('input-time');
const inputNote    = document.getElementById('input-note');
const colorDots    = document.querySelectorAll('.color-dot');
const upcomingList = document.getElementById('upcoming-list');
const modal        = document.getElementById('modal');
const modalTitle   = document.getElementById('modal-title');
const modalBody    = document.getElementById('modal-body');
const modalClose   = document.getElementById('modal-close');

/* ── Persistence ── */
function loadEvents() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

/* ── Calendar rendering ── */
function renderCalendar() {
  const year  = currentDate.getFullYear();
  const month = currentDate.getMonth();

  monthLabel.textContent = new Date(year, month, 1)
    .toLocaleString('id-ID', { month: 'long', year: 'numeric' });

  const firstDay  = new Date(year, month, 1).getDay();
  const daysInMon = new Date(year, month + 1, 0).getDate();
  const daysInPrev= new Date(year, month, 0).getDate();
  const today     = new Date();

  daysGrid.innerHTML = '';

  const totalCells = Math.ceil((firstDay + daysInMon) / 7) * 7;

  for (let i = 0; i < totalCells; i++) {
    const cell = document.createElement('div');
    cell.className = 'day-cell';

    let day, cellDate, otherMonth = false;

    if (i < firstDay) {
      day = daysInPrev - firstDay + i + 1;
      cellDate = new Date(year, month - 1, day);
      otherMonth = true;
    } else if (i >= firstDay + daysInMon) {
      day = i - firstDay - daysInMon + 1;
      cellDate = new Date(year, month + 1, day);
      otherMonth = true;
    } else {
      day = i - firstDay + 1;
      cellDate = new Date(year, month, day);
    }

    if (otherMonth) cell.classList.add('other-month');

    const isToday =
      cellDate.getFullYear() === today.getFullYear() &&
      cellDate.getMonth()    === today.getMonth()    &&
      cellDate.getDate()     === today.getDate();

    if (isToday) cell.classList.add('today');

    const numEl = document.createElement('div');
    numEl.className = 'day-num';
    numEl.textContent = day;
    cell.appendChild(numEl);

    const dateStr = formatDate(cellDate);
    const dayEvents = events.filter(e => e.date === dateStr);

    dayEvents.slice(0, 3).forEach(ev => {
      const pill = document.createElement('div');
      pill.className = 'event-pill';
      pill.style.background = COLOR_MAP[ev.color] || COLOR_MAP.indigo;
      pill.textContent = (ev.time ? ev.time + ' ' : '') + ev.title;
      pill.addEventListener('click', e => { e.stopPropagation(); openModal(dateStr); });
      cell.appendChild(pill);
    });

    if (dayEvents.length > 3) {
      const more = document.createElement('div');
      more.className = 'more-events';
      more.textContent = `+${dayEvents.length - 3} lainnya`;
      cell.appendChild(more);
    }

    cell.addEventListener('click', () => {
      inputDate.value = dateStr;
      if (dayEvents.length > 0) openModal(dateStr);
    });

    daysGrid.appendChild(cell);
  }
}

/* ── Modal ── */
function openModal(dateStr) {
  const dayEvents = events.filter(e => e.date === dateStr);
  if (dayEvents.length === 0) return;

  const d = new Date(dateStr + 'T00:00:00');
  modalTitle.textContent = d.toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  modalBody.innerHTML = '';

  dayEvents
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
    .forEach(ev => {
      const item = document.createElement('div');
      item.className = 'modal-event-item';

      const dot = document.createElement('div');
      dot.className = 'modal-event-color';
      dot.style.background = COLOR_MAP[ev.color] || COLOR_MAP.indigo;

      const info = document.createElement('div');
      info.style.flex = '1';

      const title = document.createElement('div');
      title.className = 'modal-event-title';
      title.textContent = ev.title;

      const time = document.createElement('div');
      time.className = 'modal-event-time';
      time.textContent = ev.time ? `⏰ ${ev.time}` : '(Tanpa waktu)';

      info.appendChild(title);
      info.appendChild(time);

      if (ev.note) {
        const note = document.createElement('div');
        note.className = 'modal-event-note';
        note.textContent = ev.note;
        info.appendChild(note);
      }

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-delete';
      delBtn.textContent = '✕';
      delBtn.title = 'Hapus event';
      delBtn.addEventListener('click', () => {
        deleteEvent(ev.id);
        if (events.filter(e => e.date === dateStr).length === 0) {
          closeModal();
        } else {
          openModal(dateStr);
        }
      });

      item.appendChild(dot);
      item.appendChild(info);
      item.appendChild(delBtn);
      modalBody.appendChild(item);
    });

  modal.classList.remove('hidden');
}

function closeModal() {
  modal.classList.add('hidden');
}

/* ── Event CRUD ── */
function addEvent() {
  const title = inputTitle.value.trim();
  const date  = inputDate.value;

  if (!title || !date) {
    shake(title ? inputDate : inputTitle);
    return;
  }

  const ev = {
    id:    crypto.randomUUID(),
    title,
    date,
    time:  inputTime.value  || '',
    note:  inputNote.value.trim() || '',
    color: selectedColor,
  };

  events.push(ev);
  saveEvents();

  inputTitle.value = '';
  inputTime.value  = '';
  inputNote.value  = '';

  renderCalendar();
  renderUpcoming();
}

function deleteEvent(id) {
  events = events.filter(e => e.id !== id);
  saveEvents();
  renderCalendar();
  renderUpcoming();
}

/* ── Upcoming list ── */
function renderUpcoming() {
  upcomingList.innerHTML = '';

  const today = formatDate(new Date());
  const future = events
    .filter(e => e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''))
    .slice(0, 8);

  if (future.length === 0) {
    upcomingList.innerHTML = '<p class="empty-state">Belum ada jadwal mendatang.</p>';
    return;
  }

  future.forEach(ev => {
    const item = document.createElement('div');
    item.className = 'upcoming-item';

    const dot = document.createElement('div');
    dot.className = 'upcoming-color';
    dot.style.background = COLOR_MAP[ev.color] || COLOR_MAP.indigo;

    const info = document.createElement('div');
    info.className = 'upcoming-info';

    const titleEl = document.createElement('div');
    titleEl.className = 'upcoming-title';
    titleEl.textContent = ev.title;

    const d = new Date(ev.date + 'T00:00:00');
    const dateEl = document.createElement('div');
    dateEl.className = 'upcoming-date';
    dateEl.textContent =
      d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }) +
      (ev.time ? ' · ' + ev.time : '');

    info.appendChild(titleEl);
    info.appendChild(dateEl);

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-delete';
    delBtn.textContent = '✕';
    delBtn.title = 'Hapus';
    delBtn.addEventListener('click', () => deleteEvent(ev.id));

    item.appendChild(dot);
    item.appendChild(info);
    item.appendChild(delBtn);
    upcomingList.appendChild(item);
  });
}

/* ── Helpers ── */
function formatDate(d) {
  const y  = d.getFullYear();
  const m  = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function shake(el) {
  el.style.animation = 'none';
  el.offsetHeight;
  el.style.animation = '';
  el.focus();
  el.style.borderColor = '#dc2626';
  setTimeout(() => (el.style.borderColor = ''), 1200);
}

/* ── Color picker ── */
colorDots.forEach(dot => {
  dot.addEventListener('click', () => {
    colorDots.forEach(d => d.classList.remove('active'));
    dot.classList.add('active');
    selectedColor = dot.dataset.color;
  });
});

/* ── Navigation ── */
prevBtn.addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
});

nextBtn.addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
});

todayBtn.addEventListener('click', () => {
  currentDate = new Date();
  renderCalendar();
});

addBtn.addEventListener('click', addEvent);

inputTitle.addEventListener('keydown', e => { if (e.key === 'Enter') addEvent(); });

modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ── Set default date input to today ── */
inputDate.value = formatDate(new Date());

/* ── Init ── */
renderCalendar();
renderUpcoming();
