guardia('cliente');

let pedidos = [];
let selId = null;   // pedido seleccionado 
const seleccionado = () => pedidos.find((p) => p.id === selId);

function render() {
  pedidos = cargarPedidos();   // siempre desde localStorage; no se escribe nada al cargar
  if (!seleccionado()) selId = null;
  $('tbody').innerHTML = pedidos.map((p) => {
    const marcado = p.id === selId;
    return `<tr class="${marcado ? 'sel' : ''}">
      <td><input type="checkbox" data-id="${p.id}" aria-label="Seleccionar pedido ${p.id}" ${marcado ? 'checked' : ''}></td>
      <td><strong>${p.id}</strong></td>
      <td>${esc(p.nombre)}</td>
      <td>${esc(p.correo)}</td>
      <td>${esc(p.telefono)}</td>
      <td class="num"><strong>${clp(p.total)}</strong></td>
    </tr>`;
  }).join('') || '<tr><td colspan="6" class="vacio">No hay pedidos ingresados.</td></tr>';

  $('sel-info').textContent = selId ? `Pedido ${selId} seleccionado.` : 'Selecciona un pedido para editar o eliminar.';
  $('btn-editar').disabled = $('btn-eliminar').disabled = !selId;
}

$('tbody').addEventListener('change', (e) => {
  if (!e.target.matches('input[type=checkbox]')) return;
  selId = e.target.checked ? Number(e.target.dataset.id) : null;
  render();
});

// Editar: reutiliza el formulario de Pedidos en modo edición
$('btn-editar').addEventListener('click', () => {
  location.href = 'pedidos.html?editar=' + selId;
});

$('btn-eliminar').addEventListener('click', () => {
  const p = seleccionado();
  modal({
    titulo: 'Eliminar pedido',
    cuerpo: `<p>Vas a eliminar el pedido <strong>N° ${p.id}</strong> de <strong>${esc(p.nombre)}</strong> por ${clp(p.total)}.</p>
             <p>Esta acción no se puede deshacer.</p>`,
    si: 'Sí, eliminar',
    accion: () => {
      pedidos = pedidos.filter((x) => x.id !== p.id);
      selId = null;
      guardarPedidos(pedidos);
      render();
      toast(`Pedido ${p.id} eliminado.`);
    },
  });
});

render();
toastPendiente();

// Al volver con "Atrás" el navegador puede mostrar la página en caché: se refrescan los datos
window.addEventListener('pageshow', (e) => { if (e.persisted) render(); });
