if (sessionStorage.getItem('user') !== 'admin') {
  location.href = 'index.html';
}
document.getElementById('logout').addEventListener('click', () => {
  sessionStorage.clear();
  location.href = 'index.html';
});

const KEY = 'productos';
const INICIAL = [
  [1, 'Spaghetti 400 g', 120, 1290],
  [2, 'Tallo de apio atado', 40, 990],
  [3, 'Tallo de perejil', 25, 590],
  [4, 'Tallo de brócoli', 18, 1490],
  [5, 'Arroz grado 1 kg', 300, 1590],
  [6, 'Leche entera 1 L', 210, 1190],
  [7, 'Palta Hass malla 1 kg', 64, 4990],
  [8, 'Pan de molde integral', 52, 2390],
  [9, 'Aceite de maravilla 900 ml', 88, 2790],
  [10, 'Tomates kg', 0, 1890],
  [11, 'Huevos Docena', 95, 3490],
  [12, 'Detergente líquido 3 L', 33, 6990],
].map(([id, nombre, cantidad, valor]) => ({
  id, nombre, cantidad, valor, imagen: '',
  estado: cantidad === 0 ? 'Deshabilitado' : 'Habilitado',
}));

function cargar() {
  try {
    const guardado = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(guardado)) return guardado;
  } catch (e) { /* sin datos válidos: usa los iniciales */ }
  return INICIAL;
}
function guardar() {
  try { localStorage.setItem(KEY, JSON.stringify(productos)); } catch (e) { /* sin almacenamiento */ }
}

let productos = cargar();
let selId = null;    // producto seleccionado en la tabla
let editId = null;   // null = ingresando uno nuevo
 
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const clp = (n) => '$' + n.toLocaleString('es-CL');
const estadoDe = (p) => (p.cantidad === 0 ? 'Deshabilitado' : p.estado); // regla de stock
const siguienteId = () => Math.max(0, ...productos.map((p) => p.id)) + 1;
const seleccionado = () => productos.find((p) => p.id === selId);
const mostrar = (vista) => {
  $('vista-lista').hidden = vista !== 'lista';
  $('vista-form').hidden = vista !== 'form';
};

let timer;
function toast(texto) {
  const el = $('toast');
  el.textContent = texto;
  el.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), 2500);
}

function confirmar({ titulo, texto, si, peligro, accion }) {
  $('modal-titulo').textContent = titulo;
  $('modal-texto').textContent = texto;
  $('modal-si').textContent = si;
  $('modal-si').className = peligro ? 'btn-danger' : '';
  $('modal-si').onclick = () => { $('modal').close(); accion(); };
  $('modal').showModal();
}
$('modal-no').addEventListener('click', () => $('modal').close());


function miniatura(p) {
  const letra = esc(p.nombre.charAt(0).toUpperCase());
  const img = p.imagen
    ? `<img src="${esc(p.imagen)}" alt="" data-l="${letra}" onerror="this.replaceWith(this.dataset.l)">`
    : letra;
  return `<span class="thumb">${img}</span>`;
}

function renderTabla() {
  $('tbody').innerHTML = productos.map((p) => {
    const estado = estadoDe(p);
    const off = estado === 'Deshabilitado' ? ' off' : '';
    const marcado = p.id === selId;
    return `<tr class="${marcado ? 'sel' : ''}">
      <td><input type="checkbox" data-id="${p.id}" aria-label="Seleccionar ${esc(p.nombre)}" ${marcado ? 'checked' : ''}></td>
      <td><strong>${p.id}</strong></td>
      <td>${miniatura(p)}</td>
      <td>${esc(p.nombre)}</td>
      <td class="num">${p.cantidad}</td>
      <td class="num">${clp(p.valor)}</td>
      <td><span class="badge${off}">${estado}</span></td>
    </tr>`;
  }).join('');

  const sel = seleccionado();
  $('sel-info').textContent = sel ? `${sel.nombre} seleccionado.` : 'Selecciona un producto para editar o eliminar.';
  $('btn-editar').disabled = $('btn-eliminar').disabled = !sel;
}

$('tbody').addEventListener('change', (e) => {
  if (!e.target.matches('input[type=checkbox]')) return;
  selId = e.target.checked ? Number(e.target.dataset.id) : null; // selección única
  renderTabla();
});

function abrirForm(p) {
  editId = p ? p.id : null;
  $('form-titulo').textContent = p ? `Editar producto N° ${p.id}` : 'Ingresar producto';
  $('form-sub').textContent = p ? 'Datos cargados del producto seleccionado.' : 'Completa los datos del nuevo producto.';
  $('f-id').value = p ? p.id : siguienteId();
  $('f-nombre').value = p ? p.nombre : '';
  $('f-cantidad').value = p ? p.cantidad : '';
  $('f-valor').value = p ? p.valor : '';
  $('f-valor').readOnly = !!p;
  $('f-valor-ayuda').textContent = p ? 'Bloqueado: producto usado en pedidos e históricos.' : '';
  $('f-imagen').value = p ? p.imagen : '';
  $('f-estado').value = p ? estadoDe(p) : 'Habilitado';
  $('f-error').textContent = '';
  mostrar('form');
}

$('f-cantidad').addEventListener('input', () => {
  if ($('f-cantidad').value.trim() === '0') $('f-estado').value = 'Deshabilitado';
});

$('btn-ingresar').addEventListener('click', () => abrirForm(null));
$('btn-editar').addEventListener('click', () => abrirForm(seleccionado()));

$('btn-volver').addEventListener('click', () => confirmar({
  titulo: 'Volver al inventario',
  texto: 'Los cambios que no hayas guardado se perderán.',
  si: 'Sí, volver',
  accion: () => mostrar('lista'),
}));

$('btn-borrar').addEventListener('click', () => confirmar({
  titulo: 'Borrar campos',
  texto: 'Se limpiarán los campos editables del formulario.',
  si: 'Sí, borrar',
  accion: () => {
    $('f-nombre').value = $('f-cantidad').value = $('f-imagen').value = '';
    if (!$('f-valor').readOnly) $('f-valor').value = '';
    $('f-estado').value = 'Habilitado';
    $('f-error').textContent = '';
  },
}));

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const nombre = $('f-nombre').value.trim();
  const cant = $('f-cantidad').value.trim();
  const valor = $('f-valor').value.trim();
  const imagen = $('f-imagen').value.trim();

  const error =
    !nombre ? 'Ingresa el nombre del producto.' :
    !/^\d+$/.test(cant) ? 'La cantidad debe ser un entero mayor o igual a 0.' :
    !/^\d+$/.test(valor) || Number(valor) === 0 ? 'El valor debe ser un entero mayor a 0.' :
    imagen && !/^https?:\/\//i.test(imagen) ? 'La imagen debe ser una URL que empiece con http:// o https://.' : '';
  if (error) { $('f-error').textContent = error; return; }

  const cantidad = Number(cant);
  const datos = {
    nombre, cantidad, valor: Number(valor), imagen,
    estado: cantidad === 0 ? 'Deshabilitado' : $('f-estado').value,
  };

  if (editId === null) {
    productos.push({ id: siguienteId(), ...datos });
    toast('Producto creado correctamente.');
  } else {
    Object.assign(productos.find((p) => p.id === editId), datos);
    toast('Producto guardado correctamente.');
  }
  guardar();
  renderTabla();
  mostrar('lista');
});

$('btn-eliminar').addEventListener('click', () => {
  const p = seleccionado();
  confirmar({
    titulo: 'Eliminar producto',
    texto: `¿Seguro que quieres eliminar "${p.nombre}" (N° ${p.id})? Esta acción no se puede deshacer.`,
    si: 'Sí, eliminar',
    peligro: true,
    accion: () => {
      productos = productos.filter((x) => x.id !== p.id);
      selId = null;
      guardar();
      renderTabla();
      toast('Producto eliminado correctamente.');
    },
  });
});

renderTabla();
