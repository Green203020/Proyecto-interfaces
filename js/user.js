// Solo el cliente puede ver esta vista
if (sessionStorage.getItem('user') !== 'cliente') {
  location.href = 'index.html';
}

document.getElementById('logout').addEventListener('click', () => {
  sessionStorage.removeItem('user');
  location.href = 'index.html';
});
