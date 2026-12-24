// Sends the owner to the password-protected print room on the booking server.
const base = (window.STW_BOOKING_API || '').replace(/\/+$/, '');
const text = document.getElementById('officeText'), link = document.getElementById('officeLink');
if (base) {
  link.href = base + '/office';
  link.hidden = false;
  location.replace(link.href);
} else {
  text.textContent = 'The print room is not turned on yet.';
}
