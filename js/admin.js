// Solo el admin puede ver esta vista
if (sessionStorage.getItem('user') !== 'admin') {
  location.href = 'index.html';
}

document.getElementById('logout').addEventListener('click', () => {
  sessionStorage.removeItem('user');
  location.href = 'index.html';
});
