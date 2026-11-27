const USERS = { admin: 'Admin123', cliente: 'Cliente123' };

const form = document.getElementById('login');
const userInput = document.getElementById('user');
const passInput = document.getElementById('pass');
const msg = document.getElementById('msg');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const user = userInput.value.trim();
  const pass = passInput.value;

  if (!user || !pass) {
    return show('Completa usuario y contraseña.', false);
  }
  if (USERS[user] === pass) {
    sessionStorage.setItem('user', user);
    if (user === 'admin') {
      location.href = 'admin.html';
      return;
    }
    return show('Ingreso exitoso. Bienvenido, ' + user + '.', true);
  }
  show('Usuario o contraseña incorrectos.', false);
});

function show(text, ok) {
  msg.textContent = text;
  msg.className = ok ? 'ok' : 'error';
  userInput.classList.toggle('error', !ok);
  passInput.classList.toggle('error', !ok);
}
