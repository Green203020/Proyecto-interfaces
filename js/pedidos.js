guardia('cliente');

const catalogo = productosDisponibles();
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const cantidadValida = (v) => /^\d+$/.test(v.trim()) && Number(v) >= 1 && Number(v) <= 100;

// ---------- Datos del cliente ----------
const CAMPOS = [
  { id: 'nombre', label: 'Nombre completo', ok: (v) => /\S+\s+\S+/.test(v), msg: 'Ingresa nombre y apellido.' },
  { id: 'run', label: 'RUN', ok: (v) => /^\d{1,2}\.\d{3}\.\d{3}-[\dK]$/.test(v), msg: 'Formato inválido. Ej: 12.345.678-K (K en mayúscula).' },
  { id: 'telefono', label: 'Teléfono', ok: (v) => /^\+\d{10,13}$/.test(v), msg: 'Usa código de país y número. Ej: +56987654321' },
  { id: 'correo', label: 'Correo electrónico', ok: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), msg: 'Correo inválido. Ej: nombre@apellido.cl' },
  { id: 'direccion', label: 'Dirección', ok: (v) => v.length >= 5, msg: 'Ingresa calle, número y comuna.' },
];

document.querySelectorAll('.fld small').forEach((s) => { s.dataset.hint = s.textContent; });

function marcar(id, mensaje) {
  const caja = $(id).closest('.fld');
  caja.classList.toggle('bad', !!mensaje);
  caja.querySelector('small').textContent = mensaje || caja.querySelector('small').dataset.hint;
}

$('form').addEventListener('input', (e) => {
  const caja = e.target.closest('.fld');
  if (caja && caja.classList.contains('bad')) marcar(e.target.id, '');
});

// ---------- Detalle del pedido ----------
let seq = 0;

function agregarFila(l) {
  const n = ++seq;
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td><input class="cant" type="number" min="1" max="100" step="1" placeholder="0-100" aria-label="Cantidad"></td>
    <td><div class="prod">
      <span class="thumb"></span>
      <input class="prod-in" type="text" list="dl${n}" placeholder="Buscar producto (3+ letras)" autocomplete="off" aria-label="Producto">
      <datalist id="dl${n}"></datalist>
    </div></td>
    <td><input class="unit" type="text" placeholder="—" readonly tabindex="-1" aria-label="Valor unitario"></td>
    <td><input class="venta" type="text" placeholder="—" readonly tabindex="-1" aria-label="Valor venta"></td>`;
  if (l) {
    tr.querySelector('.cant').value = l.cantidad;
    tr.querySelector('.prod-in').value = l.nombre;
    Object.assign(tr.dataset, { pid: l.productoId, nombre: l.nombre, valor: l.valor });
  }
  $('filas').appendChild(tr);
}

function cargarFilas(lineas = []) {
  $('filas').innerHTML = '';
  for (let i = 0; i < Math.max(5, lineas.length); i++) agregarFila(lineas[i]);
  recalcular();
}

function filaVacia(tr) {
  return !tr.dataset.pid && !tr.querySelector('.cant').value.trim() && !tr.querySelector('.prod-in').value.trim();
}

function recalcular() {
  let total = 0;
  const filas = document.querySelectorAll('#filas tr');
  filas.forEach((tr) => {
    const hay = !!tr.dataset.pid;
    const cant = tr.querySelector('.cant').value;
    const venta = hay && cantidadValida(cant) ? Number(cant) * Number(tr.dataset.valor) : 0;
    tr.querySelector('.thumb').textContent = hay ? tr.dataset.nombre.charAt(0).toUpperCase() : '';
    tr.querySelector('.unit').value = hay ? clp(Number(tr.dataset.valor)) : '';
    tr.querySelector('.venta').value = venta ? clp(venta) : '';
    total += venta;
  });
  $('total').value = clp(total);
  $('cnt').textContent = filas.length + (filas.length === 1 ? ' fila' : ' filas');
  $('btn-menos').disabled = [...filas].filter(filaVacia).length <= 1;
}

$('btn-mas').addEventListener('click', () => { agregarFila(); recalcular(); });
$('btn-menos').addEventListener('click', () => { const vacias = [...$('filas').children].filter(filaVacia);
  if (vacias.length > 1) vacias.at(-1).remove();
  recalcular(); });

// Buscador: sugiere desde 3 letras y fija el producto cuando el texto coincide exacto
$('filas').addEventListener('input', (e) => {
  const tr = e.target.closest('tr');
  e.target.classList.remove('bad');
  $('e-det').textContent = '';
  $('det').classList.remove('bad');

  if (e.target.matches('.prod-in')) {
    const q = norm(e.target.value);
    tr.querySelector('datalist').innerHTML = q.length >= 3
      ? catalogo.filter((p) => norm(p.nombre).includes(q)).map((p) => `<option value="${esc(p.nombre)}">`).join('')
      : '';
    const p = catalogo.find((x) => norm(x.nombre) === q);
    if (p) Object.assign(tr.dataset, { pid: p.id, nombre: p.nombre, valor: p.valor });
    else ['pid', 'nombre', 'valor'].forEach((k) => delete tr.dataset[k]);
  }
  recalcular();
});

// Revisa el detalle y marca filas con problemas. Devuelve true si es válido.
function validarDetalle() {
  let validas = 0, incompletas = false, repetidas = false;
  const vistos = new Set();
  document.querySelectorAll('#filas tr').forEach((tr) => {
    const cant = tr.querySelector('.cant'), prod = tr.querySelector('.prod-in');
    const vacia = !cant.value.trim() && !prod.value.trim();
    const okC = vacia || cantidadValida(cant.value), okP = vacia || !!tr.dataset.pid;
    cant.classList.toggle('bad', !okC);
    prod.classList.toggle('bad', !okP);
    if (vacia) return;
    if (!okC || !okP) { incompletas = true; return; }
    if (vistos.has(tr.dataset.pid)) { prod.classList.add('bad'); repetidas = true; return; }
    vistos.add(tr.dataset.pid);
    validas++;
  });
  const msg = incompletas ? 'Completa cantidad (1 a 100) y producto en las filas marcadas.'
    : repetidas ? 'No repitas productos en el detalle.'
    : !validas ? 'Agrega al menos un producto con cantidad.' : '';
  $('e-det').textContent = msg;
  $('det').classList.toggle('bad', !!msg);
  return !msg;
}

// ---------- Formulario ----------
function limpiar() {
  CAMPOS.forEach((c) => { $(c.id).value = ''; marcar(c.id, ''); });
  $('e-det').textContent = '';
  $('det').classList.remove('bad');
  cargarFilas();
}

function validar() {
  const errores = [];
  CAMPOS.forEach((c) => {
    const v = $(c.id).value.trim();
    const m = !v ? 'Campo obligatorio.' : c.ok(v) ? '' : c.msg;
    marcar(c.id, m);
    if (m) errores.push(c.label);
  });
  if (!validarDetalle()) errores.push('Detalle del pedido');
  return errores;
}

function leerFormulario() {
  const detalle = [...document.querySelectorAll('#filas tr')]
    .filter((tr) => tr.dataset.pid && cantidadValida(tr.querySelector('.cant').value))
    .map((tr) => ({
      cantidad: Number(tr.querySelector('.cant').value),
      productoId: Number(tr.dataset.pid),
      nombre: tr.dataset.nombre,
      valor: Number(tr.dataset.valor),
    }));
  const datos = {};
  CAMPOS.forEach((c) => { datos[c.id] = $(c.id).value.trim(); });
  return { ...datos, detalle, total: detalle.reduce((s, l) => s + l.cantidad * l.valor, 0) };
}

$('btn-borrar').addEventListener('click', () => modal({
  titulo: 'Borrar formulario',
  cuerpo: '<p>Se limpiarán todos los campos y el detalle del pedido.</p>',
  si: 'Sí, borrar',
  accion: limpiar,
}));

// Modo edición: pedidos.html?editar=<Nº pedido> (llega desde Pedido Ingresado)
const editando = cargarPedidos().find((p) => p.id === Number(new URLSearchParams(location.search).get('editar')));

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const errores = validar();
  if (errores.length) {
    modal({
      titulo: 'No se pudo enviar el pedido',
      cuerpo: '<p>Todos los campos son obligatorios. Corrige los campos destacados en rojo:</p>',
      lista: errores,
      si: 'Revisar campos',
      no: null,
    });
    return;
  }
  const datos = leerFormulario();

  // Siempre se lee el arreglo vigente al momento de enviar (no el de cuando se abrió la página)
  const actual = cargarPedidos();
  const id = editando ? editando.id : Math.max(1000, ...actual.map((p) => p.id)) + 1;
  const i = actual.findIndex((p) => p.id === id);
  if (i >= 0) actual[i] = { id, ...datos };
  else actual.push({ id, ...datos });
  guardarPedidos(actual);

  // Comprueba que realmente quedó guardado antes de avisar al usuario
  if (!leer('pedidos', []).some((p) => p.id === id)) {
    modal({
      titulo: 'No se pudo guardar el pedido',
      cuerpo: '<p>El navegador no permitió guardar los datos (localStorage). Abre el sitio desde un servidor local o GitHub Pages e inténtalo de nuevo.</p>',
      si: 'Entendido',
      no: null,
    });
    return;
  }
  sessionStorage.setItem('toast', editando ? `Pedido ${id} actualizado.` : `Pedido ${id} enviado correctamente.`);
  location.href = 'pedido-ingresado.html';
});

// ---------- Inicio ----------
if (editando) {
  $('titulo').textContent = `Editar pedido N° ${editando.id}`;
  $('btn-enviar').textContent = 'Guardar cambios';
  CAMPOS.forEach((c) => { $(c.id).value = editando[c.id]; });
  cargarFilas(editando.detalle);
} else {
  cargarFilas();
}
