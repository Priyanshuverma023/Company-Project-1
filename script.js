const STORAGE_KEY = 'appointments';
let appointments = [];

//Track to editable appointment
let editingId = null;

if('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}
 
document.addEventListener('DOMContentLoaded', () => {
  loadAppointments();
  setupForm();
  setupNotificationToggle();
  setupSoundToggle();
  checkReminders();
  setInterval(checkReminders, 5000);
});
 
function setupForm() {
  const form = document.getElementById('appointmentForm');
  if (!form) return;
 
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    addAppointment();
  });
}

function checkForDuplicates(doctor,date,time) {
  return appointments.some(apt => apt.doctor.toLowerCase().trim() === doctor.toLowerCase().trim() && apt.date === date && apt.time === time);
}
 
function addAppointment() {
  const doctor = document.getElementById('doctorName').value.trim();
  const specialty = document.getElementById('specialty').value.trim();
  const date = document.getElementById('appointmentDate').value;
  const time = document.getElementById('appointmentTime').value;
  const reminder = document.getElementById('reminderTime').value;
  const notes = document.getElementById('notes').value.trim();
 
  if (!doctor || !date || !time) {
    showToast('Please fill all required fields!', 'error');
    return;
  }
 
  const appointment = {
    id: Date.now(),
    doctor,
    specialty,
    date,
    time,
    reminder: parseInt(reminder),
    notes,
    notified: false
  };
 
  appointments.push(appointment);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
  document.getElementById('appointmentForm').reset();
  loadAppointments();
  showToast('✓ Appointment scheduled successfully!', 'success');
}
 
function loadAppointments() {
  const stored = localStorage.getItem(STORAGE_KEY);
  appointments = stored ? JSON.parse(stored) : [];
 
  const container = document.getElementById('appointmentsList');
  const countEl = document.getElementById('appointmentCount');
 
  if (!container || !countEl) return;
 
  container.innerHTML = '';
  countEl.textContent = `${appointments.length} Scheduled`;
 
  if(appointments.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: #999; padding: 40px; grid-column: 1/-1;">No appointments scheduled yet</p>';
    return;
  }
 
  appointments.forEach(apt => {
    const card = createAppointmentCard(apt);
    container.appendChild(card);
  });
}
 
function createAppointmentCard(apt) {
  const card = document.createElement('div');
  card.className = 'appointment-card';
 
  const appointmentDateTime = new Date(`${apt.date}T${apt.time}`);
  const now = new Date();
  const isPast = appointmentDateTime < now;

  if (editingId === apt.id) {
    
    card.classList.add('edit-mode');  
    card.innerHTML = `
      <div class="appointment-card-content">
        <div class="edit-form-grid">
          <div class="edit-form-group">
            <label>Doctor Name</label>
            <input type="text" id="edit-doctor-${apt.id}" value="${apt.doctor}" required>
          </div>

          <div class="edit-form-group">
            <label>Specialty</label>
            <input type="text" id="edit-specialty-${apt.id}" value="${apt.specialty || ''}">
          </div>

          <div class="edit-form-group">
            <label>Appointment Date</label>
            <input type="date" id="edit-date-${apt.id}" value="${apt.date}" required>
          </div>

          <div class="edit-form-group">
            <label>Appointment Time</label>
            <input type="time" id="edit-time-${apt.id}" value="${apt.time}" required>
          </div>

          <div class="edit-form-group">
            <label>Remind Me Before</label>
            <select id="edit-reminder-${apt.id}">
              <option value="1" ${apt.reminder === 1 ? 'selected' : ''}>1 minute</option>
              <option value="5" ${apt.reminder === 5 ? 'selected' : ''}>5 minutes</option>
              <option value="15" ${apt.reminder === 15 ? 'selected' : ''}>15 minutes</option>
              <option value="30" ${apt.reminder === 30 ? 'selected' : ''}>30 minutes</option>
              <option value="60" ${apt.reminder === 60 ? 'selected' : ''}>1 hour</option>
              <option value="120" ${apt.reminder === 120 ? 'selected' : ''}>2 hours</option>
              <option value="1440" ${apt.reminder === 1440 ? 'selected' : ''}>1 day</option>
            </select>
          </div>

          <div class="edit-form-group full-width">
            <label>Notes</label>
            <textarea id="edit-notes-${apt.id}">${apt.notes || ''}</textarea>
          </div>
        </div>

        <div class="edit-buttons">
          <button class="btn-save" onclick="saveEdit(${apt.id})">✓ Save Changes</button>
          <button class="btn-cancel" onclick="cancelEdit()">✕ Cancel</button>
        </div>
      </div>
    `;
  } else {
    
    card.innerHTML = `
      <div class="appointment-card-content">
        <h4>${apt.doctor}</h4>
        ${apt.specialty ? `<p style="color: #666; font-size: 14px; margin-bottom: 10px;">${apt.specialty}</p>` : ''}
    
        <div style="font-size: 13px; color: #666; margin-bottom: 8px;">
          <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"
              xmlns="http://www.w3.org/2000/svg">
              <path d="M19 4H18V2H16V4H8V2H6V4H5C3.89 4 3.01 4.9 3.01 6L3 20C3 21.1 3.89 22 5 22H19C20.1 22 21 21.1 21 20V6C21 4.9 20.1 4 19 4ZM19 20H5V9H19V20Z"/>
            </svg>
            ${apt.date} at ${apt.time}
          </div>
    
          <div style="display: flex; align-items: center; gap: 6px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"
              xmlns="http://www.w3.org/2000/svg">
              <path d="M12 22C13.1 22 14 21.1 14 20H10C10 21.1 10.89 22 12 22ZM18 16V11C18 7.93 16.36 5.36 13.5 4.68V4C13.5 3.17 12.83 2.5 12 2.5C11.17 2.5 10.5 3.17 10.5 4V4.68C7.63 5.36 6 7.92 6 11V16L4 18V19H20V18L18 16Z"/>
            </svg>
            Remind ${apt.reminder} minutes before
          </div>
        </div>
    
        ${apt.notes ? `
          <p style="background: #f0f0f0; padding: 8px; border-radius: 4px; font-size: 12px; margin-top: 8px;">
            ${apt.notes}
          </p>` : ''
        }
      </div>
    
      <div class="appointment-buttons">
      
        <button class="btn-edit" onclick="startEdit(${apt.id})" title="Edit">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"
            xmlns="http://www.w3.org/2000/svg">
            <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z"/>
            <path d="M20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
          </svg>
        </button>
        <!-- Delete button (existing) -->
        <button class="btn-delete" onclick="deleteAppointment(${apt.id})" title="Delete">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"
            xmlns="http://www.w3.org/2000/svg">
            <path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM7 9h2v9H7V9z"/>
          </svg>
        </button>
      </div>
    `;
  }
 
  return card;
}

function startEdit(id) {
  editingId = id;
  loadAppointments();
}

function saveEdit(id) {
  const doctor = document.getElementById(`edit-doctor-${id}`).value.trim();
  const specialty = document.getElementById(`edit-specialty-${id}`).value.trim();
  const date = document.getElementById(`edit-date-${id}`).value;
  const time = document.getElementById(`edit-time-${id}`).value;
  const reminder = document.getElementById(`edit-reminder-${id}`).value;
  const notes = document.getElementById(`edit-notes-${id}`).value.trim();

  if(!doctor || !date || !time) {
    showToast('Please fill all required fields!','error');
    return;
  }

  const currentAppt = appointments.find(apt => apt.id === id);
  const isDuplicate = appointments.some(apt => apt.id !== id && apt.doctor.toLowerCase().trim() === doctor.toLowerCase().trim() && apt.date === date && apt.time === time);

  if(isDuplicate) {
    showToast('Another appointment with same doctor, date & time already exist!','error');
    return;
  }

const appointmentIndex = appointments.findIndex(apt => apt.id === id);
if(appointmentIndex !== -1) {
  const originalApt = appointments[appointmentIndex];
  
  const dateChanged = originalApt.date !== date;
  const timeChanged = originalApt.time !== time;
  const reminderChanged = originalApt.reminder !== parseInt(reminder);

  const shouldResetNotified = dateChanged || timeChanged || reminderChanged;

  console.log('Edit Debug:', {
    dateChanged,
    timeChanged,
    reminderChanged,
    shouldResetNotified,
    oldNotified: originalApt.notified,
    newNotified: shouldResetNotified? false : originalApt.notified
  });
  

  appointments[appointmentIndex] = {
    ...appointments[appointmentIndex],
    doctor,
    specialty,
    date,
    time,
    reminder: parseInt(reminder),
    notes,
    notified: shouldResetNotified ? false : originalApt.notified
  };
  localStorage.setItem(STORAGE_KEY,JSON.stringify(appointments));
  editingId = null;
  loadAppointments();
  showToast('✓ Appointment updated successfully!', 'success')
}
}

function cancelEdit() {
  editingId = null;
  loadAppointments();
}
 
function deleteAppointment(id) {
  appointments = appointments.filter(apt => apt.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
  loadAppointments();
  showToast('✓ Appointment deleted', 'success');
}
 
function setupNotificationToggle() {
  const toggle = document.getElementById('notificationToggle');
  if (!toggle) return;
 
  if ('Notification' in window && Notification.permission === 'granted') {
    toggle.classList.add('active');
    const statusEl = document.getElementById('notificationStatus');
    if (statusEl) statusEl.textContent = 'Notifications Enabled ✓';
  }
 
  toggle.addEventListener('click', requestNotificationPermission);
}
 
function requestNotificationPermission() {
  if (!('Notification' in window)) {
    showToast('Notifications not supported in your browser', 'error');
    return;
  }
 
  if (Notification.permission === 'granted') {
    showToast('Notifications already enabled!', 'success');
    return;
  }
 
  if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        document.getElementById('notificationToggle').classList.add('active');
        const statusEl = document.getElementById('notificationStatus');
        if (statusEl) statusEl.textContent = 'Notifications Enabled ✓';
        showToast('✓ Notifications enabled!', 'success');
      } else {
        showToast('✗ Permission denied', 'error');
      }
    });
  } else {
    showToast('Permission previously denied. Enable in browser settings.', 'error');
  }
}
 
function setupSoundToggle() {
const toggle = document.getElementById('soundToggleForm');
if (!toggle) return;


const soundEnabled = localStorage.getItem('soundEnabled') === 'true';
toggle.checked = soundEnabled;


toggle.addEventListener('change', () => {
const newState = toggle.checked;
localStorage.setItem('soundEnabled', newState.toString());


if (newState) {
const audio = new Audio('/bellSound/u_7xr5ffk4oq-opening-bell-421471.mp3');
audio.volume = 0.01;
audio.play().catch(() => {});


showToast('✓ Sound enabled!', 'success');
} else {
showToast('✓ Sound disabled!', 'info');
}
});
}
 
function checkReminders() {
  if (Notification.permission !== 'granted') return;
 
  const now = new Date();
  const nowMs = now.getTime();
 
  appointments.forEach((apt, index) => {
    if (apt.notified) {
      console.log(`Skipping ${apt.doctor} - already notified`)
      return;
    }; //critical 
 
    const appointmentDateTime = new Date(`${apt.date}T${apt.time}`);
    const appointmentMs = appointmentDateTime.getTime();
    const reminderMs = apt.reminder * 60 * 1000;
    const reminderTime = appointmentMs - reminderMs;

    const timeUntilReminder = reminderTime - nowMs;
    const timeUntilAppointment = appointmentMs - nowMs;

    console.log(`Checking ${apt.doctor}:`, {
      notified: apt.notified,
      timeUntilReminder: Math.round(timeUntilReminder / 1000) + 's',
       timeUntilAppointment: Math.round(timeUntilAppointment / 1000) + 's',
      shouldNotify: nowMs >= reminderTime && nowMs < appointmentMs
    });
    
 
    if (nowMs >= reminderTime && nowMs < appointmentMs && nowMs - reminderTime < 90000) {
      console.log(`Sending notification for ${apt.doctor}`);
      sendNotification(apt);
      appointments[index].notified = true; //critical
     updated = true
    }
  });

  if(updated) {
     localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
    console.log(' Updated appointments in localStorage'); 
  }
  console.log('Checking reminders...',new Date());
}
 
function sendNotification(apt) {
if (!navigator.serviceWorker) return;

  const title = `Doctor Appointment - ${apt.doctor}`;
  const options = {
    body: `Appointment at ${apt.time} on ${apt.date}`,
    tag: 'apt-' + apt.id, //imp
    requireInteraction: true
  };

  navigator.serviceWorker.ready.then(reg => {
    reg.showNotification(title, options);
  });
 
  // new Notification(title, options);


 
  // Play bell sound if enabled
  const soundEnabled = localStorage.getItem('soundEnabled') === 'true';
  if (soundEnabled) {
    const audio = new Audio('bellSound/u_7xr5ffk4oq-opening-bell-421471.mp3');
    audio.play().catch(err => console.log('Audio play failed:', err));
  }
 
  showToast(`Reminder sent: ${apt.doctor}`, 'success');
}
 
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
 
  const existingToast = container.querySelector('.toast');
  if(existingToast) {
    existingToast.remove();
  }
 
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
 
  container.appendChild(toast);
 
  setTimeout(() => {
    toast.classList.add('toast-remove');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
 