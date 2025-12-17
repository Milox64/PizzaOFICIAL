
document.getElementById('hamburger')?.addEventListener('click', () => {
    document.getElementById('nav-menu').classList.toggle('show');
});


let carrito = JSON.parse(localStorage.getItem('carrito')) || [];

function crearBotonQuitar(nombre, precio){
    const btn = document.createElement('button');
    btn.className = 'ml-2 bg-gray-200 text-red-800 py-1 px-2 rounded text-sm';
    btn.textContent = 'Quitar';
    btn.addEventListener('click', ()=>{
        
        const idx = carrito.findIndex(i=> i.nombre === nombre && Number(i.precio) === Number(precio));
        if(idx > -1){ carrito.splice(idx,1); actualizarCarrito(); }
    });
    return btn;
}

function actualizarCarrito() {
    const carritoDiv = document.getElementById('carrito');
    const ticketItems = document.getElementById('ticket-items');
    const totalSpan = document.getElementById('total');
    const fechaSpan = document.getElementById('fecha');

    if (!carritoDiv || !ticketItems) return;

    carritoDiv.innerHTML = '<p class="text-yellow-300 font-bold text-lg">Tu pedido actual:</p>';
    ticketItems.innerHTML = '';
    let total = 0;
    const items = {};

    carrito.forEach(item => {
        const key = `${item.nombre}-${item.precio}`;
        items[key] = items[key] || { nombre: item.nombre, precio: item.precio, cantidad: 0 };
        items[key].cantidad++;
    });

    for (let key in items) {
        const { nombre, precio, cantidad } = items[key];
        const subtotal = precio * cantidad;
        total += subtotal;

        
        const p = document.createElement('p');
        p.className = 'text-white font-semibold flex items-center justify-between';
        const span = document.createElement('span');
        span.textContent = `${nombre} ×${cantidad} = $${subtotal.toFixed(2)}`;
        p.appendChild(span);
        p.appendChild(crearBotonQuitar(nombre, precio));
        carritoDiv.appendChild(p);

        // En el ticket (sin botón)
        const li = document.createElement('li');
        li.className = 'font-bold text-lg';
        li.textContent = `${nombre} ×${cantidad} = $${subtotal.toFixed(2)}`;
        ticketItems.appendChild(li);
    }

    totalSpan.textContent = total.toFixed(2);
    fechaSpan.textContent = new Date().toLocaleString('es-MX');

    localStorage.setItem('carrito', JSON.stringify(carrito));
}


document.querySelectorAll('.add-to-cart').forEach(button => {
    button.addEventListener('click', () => {
        const item = {
            nombre: button.dataset.item,
            precio: parseFloat(button.dataset.price)
        };
        carrito.push(item);
        actualizarCarrito();
        button.textContent = '¡Agregado!';
        setTimeout(() => button.textContent = 'Agregar', 1000);
    });
});


document.getElementById('clear-cart')?.addEventListener('click', ()=>{
    if(!carrito.length) return alert('El carrito ya está vacío');
    if(confirm('¿Deseas vaciar el carrito?')){
        carrito = [];
        actualizarCarrito();
    }
});


document.getElementById('checkout-btn')?.addEventListener('click', ()=>{
    if(!carrito.length) return alert('El carrito está vacío');
    const method = document.getElementById('payment-method')?.value || 'efectivo';
    const total = Number(document.getElementById('total')?.textContent) || 0;
    // Simular procesamiento
    const friendly = method === 'efectivo' ? 'Efectivo' : method === 'tarjeta' ? 'Tarjeta' : 'Transferencia';
    if(confirm(`Pagar $${total.toFixed(2)} con ${friendly}?`)){
        alert(`Pago recibido: $${total.toFixed(2)} vía ${friendly}. Gracias por tu compra.`);
        // reset
        carrito = [];
        actualizarCarrito();
    }
});


document.getElementById('imprimir-ticket')?.addEventListener('click', () => {
    const printWindow = window.open('', '_blank');
    const ticketHTML = document.getElementById('ticket').outerHTML;
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Ticket - Pizzas Nirvana</title>
            <style>
                body { font-family: Arial, sans-serif; background: #ffd700; padding: 20px; }
                .ticket { max-width: 400px; margin: auto; background: white; padding: 20px; border: 3px solid #ff4500; border-radius: 15px; box-shadow: 0 0 20px #ff4500; }
                h3 { color: #ff4500; text-align: center; font-size: 24px; }
                p, li { color: #333; }
                .total { font-weight: bold; font-size: 20px; text-align: right; color: #ff4500; }
            </style>
        </head>
        <body>
            ${ticketHTML}
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 500);
});


document.addEventListener('DOMContentLoaded', actualizarCarrito);