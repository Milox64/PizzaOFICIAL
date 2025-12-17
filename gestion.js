// inventory.js renamed to gestion.js - simple inventory manager using localStorage
const STORAGE_KEY = 'pn_inventory_products';
const HISTORY_KEY = 'pn_inventory_history';

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }

function loadProducts(){
    try{ return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }catch(e){return []}
}
function saveProducts(list){ localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }
function loadHistory(){ try{ return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }catch(e){return []} }
function saveHistory(h){ localStorage.setItem(HISTORY_KEY, JSON.stringify(h)); }

// DOM refs
const form = document.getElementById('product-form');
const saveBtn = document.getElementById('save-btn');
const resetBtn = document.getElementById('reset-btn');
const productsTableBody = document.querySelector('#products-table tbody');
const historyEl = document.getElementById('history');
const searchInput = document.getElementById('search');
const filterCategory = document.getElementById('filter-category');
const exportBtn = document.getElementById('export-csv');
const importFile = document.getElementById('import-file');
const seedBtn = document.getElementById('seed-sample');

function renderCategories(){
    const products = loadProducts();
    const cats = Array.from(new Set(products.map(p=>p.category).filter(Boolean)));
    filterCategory.innerHTML = '<option value="">Todas las categorías</option>' + cats.map(c=>`<option value="${c}">${c}</option>`).join('');
}

function renderProducts(){
    const q = searchInput.value.toLowerCase();
    const cat = filterCategory.value;
    let products = loadProducts();
    if(cat) products = products.filter(p=>p.category===cat);
    if(q) products = products.filter(p=> (p.name||'').toLowerCase().includes(q) || (p.sku||'').toLowerCase().includes(q));

    productsTableBody.innerHTML = products.map(p=>`
        <tr>
            <td class="p-2"><img src="${p.image||'images/placeholder.png'}" alt="${p.name}"></td>
            <td class="p-2"><strong>${p.name}</strong><div class="text-sm text-gray-700">${p.description||''}</div></td>
            <td class="p-2">${p.sku||''}</td>
            <td class="p-2">$${Number(p.price).toFixed(2)}</td>
            <td class="p-2">${Number(p.quantity)||0}</td>
            <td class="p-2">
                <button data-id="${p.id}" class="edit-btn bg-yellow-200 text-red-800 py-1 px-2 rounded mr-1">Editar</button>
                <button data-id="${p.id}" class="inc-btn bg-green-500 text-white py-1 px-2 rounded mr-1">+1</button>
                <button data-id="${p.id}" class="dec-btn bg-red-600 text-white py-1 px-2 rounded mr-1">-1</button>
                <button data-id="${p.id}" class="del-btn bg-gray-300 text-red-800 py-1 px-2 rounded">Eliminar</button>
            </td>
        </tr>
    `).join('');

    // attach handlers
    document.querySelectorAll('.edit-btn').forEach(b=>b.onclick = ()=>startEdit(b.dataset.id));
    document.querySelectorAll('.del-btn').forEach(b=>b.onclick = ()=>deleteProduct(b.dataset.id));
    document.querySelectorAll('.inc-btn').forEach(b=>b.onclick = ()=>adjustStock(b.dataset.id, 1));
    document.querySelectorAll('.dec-btn').forEach(b=>b.onclick = ()=>adjustStock(b.dataset.id, -1));
}

function renderHistory(){
    const h = loadHistory().slice().reverse();
    if(!h.length) historyEl.innerHTML = '<div class="text-sm">Sin movimientos aún.</div>';
    else historyEl.innerHTML = h.map(item=>`<div><strong>${item.when}</strong> — ${item.action}: <em>${item.name}</em> (SKU: ${item.sku||''}) cantidad: ${item.change} — stock: ${item.stockAfter}</div>`).join('');
}

function startEdit(id){
    const products = loadProducts();
    const p = products.find(x=>x.id===id);
    if(!p) return;
    document.getElementById('product-id').value = p.id;
    document.getElementById('name').value = p.name;
    document.getElementById('sku').value = p.sku||'';
    document.getElementById('category').value = p.category||'';
    document.getElementById('price').value = p.price||0;
    document.getElementById('quantity').value = p.quantity||0;
    document.getElementById('supplier').value = p.supplier||'';
    document.getElementById('image').value = p.image||'';
    document.getElementById('description').value = p.description||'';
}

function resetForm(){
    form.reset();
    document.getElementById('product-id').value = '';
}

function addOrUpdateProduct(e){
    e && e.preventDefault();
    const id = document.getElementById('product-id').value || uid();
    const product = {
        id,
        name: document.getElementById('name').value.trim(),
        sku: document.getElementById('sku').value.trim(),
        category: document.getElementById('category').value.trim(),
        price: parseFloat(document.getElementById('price').value) || 0,
        quantity: parseInt(document.getElementById('quantity').value) || 0,
        supplier: document.getElementById('supplier').value.trim(),
        image: document.getElementById('image').value.trim(),
        description: document.getElementById('description').value.trim(),
    };
    let products = loadProducts();
    const exists = products.find(p=>p.id===id);
    if(exists){
        // when updating, keep history about full replace (no quantity change)
        products = products.map(p=> p.id===id ? product : p );
        saveProducts(products);
        addHistory('Actualizar producto', product, 0, product.quantity);
    } else {
        products.push(product);
        saveProducts(products);
        addHistory('Crear producto', product, product.quantity, product.quantity);
    }
    resetForm();
    renderCategories();
    renderProducts();
    renderHistory();
}

function deleteProduct(id){
    if(!confirm('Eliminar producto? Esta acción no se puede deshacer.')) return;
    let products = loadProducts();
    const p = products.find(x=>x.id===id);
    products = products.filter(x=>x.id!==id);
    saveProducts(products);
    addHistory('Eliminar producto', p, 0, 0);
    renderCategories(); renderProducts(); renderHistory();
}

function adjustStock(id, delta){
    let products = loadProducts();
    const p = products.find(x=>x.id===id);
    if(!p) return;
    p.quantity = Number(p.quantity||0) + Number(delta);
    if(p.quantity < 0) p.quantity = 0;
    saveProducts(products);
    addHistory(delta>0? 'Ajuste +':'Ajuste -', p, delta, p.quantity);
    renderProducts(); renderHistory();
}

function addHistory(action, product, change, stockAfter){
    const h = loadHistory();
    h.push({ when: new Date().toLocaleString(), action, id: product.id, name: product.name, sku: product.sku, change, stockAfter });
    saveHistory(h);
}

function exportCSV(){
    const products = loadProducts();
    if(!products.length) return alert('No hay productos para exportar');
    const header = ['id','name','sku','category','price','quantity','supplier','image','description'];
    const rows = products.map(p=> header.map(h=> '"'+String(p[h]||'').replace(/"/g,'""')+'"').join(','));
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'productos.csv'; a.click(); URL.revokeObjectURL(url);
}

function importCSVFile(file){
    const reader = new FileReader();
    reader.onload = (e)=>{
        const text = e.target.result;
        const lines = text.split(/\r?\n/).filter(Boolean);
        if(!lines.length) return alert('CSV vacío');
        const header = lines.shift().split(',').map(s=>s.replace(/^"|"$/g,''));
        const products = loadProducts();
        lines.forEach(line=>{
            const cols = line.match(/("[^"]*(?:""[^"]*)*"|[^,]+)/g).map(c=>c.replace(/^"|"$/g,'').replace(/""/g,'"'));
            const obj = {};
            header.forEach((h,i)=> obj[h]=cols[i]||'');
            obj.id = obj.id || uid();
            obj.price = parseFloat(obj.price)||0; obj.quantity = parseInt(obj.quantity)||0;
            products.push(obj);
        });
        saveProducts(products);
        renderCategories(); renderProducts();
        alert('Importación completada');
    };
    reader.readAsText(file,'UTF-8');
}

function seedSample(){
    const sample = [
        { id: uid(), name:'Masa', sku:'MAT-001', category:'Ingredientes', price:0.5, quantity:200, supplier:'Proveedor A', image:'images/masa.jpg', description:'Masa para pizzas (unidad)'} ,
        { id: uid(), name:'Queso Mozzarella', sku:'DQ-001', category:'Ingredientes', price:6.5, quantity:50, supplier:'Proveedor Lácteos', image:'images/queso.jpg', description:'Queso rallado por kg' },
        { id: uid(), name:'Pepperoni', sku:'EM-001', category:'Ingredientes', price:8.0, quantity:30, supplier:'Proveedor Embutidos', image:'images/pepperoni.jpg', description:'Pepperoni en lonchas' }
    ];
    const products = loadProducts().concat(sample);
    saveProducts(products);
    renderCategories(); renderProducts(); renderHistory();
}

// events
form.addEventListener('submit', addOrUpdateProduct);
resetBtn.addEventListener('click', resetForm);
searchInput.addEventListener('input', renderProducts);
filterCategory.addEventListener('change', renderProducts);
exportBtn.addEventListener('click', exportCSV);
importFile.addEventListener('change', (e)=>{ if(e.target.files.length) importCSVFile(e.target.files[0]); });
seedBtn.addEventListener('click', seedSample);

// init
renderCategories(); renderProducts(); renderHistory();

// If empty, we can create a placeholder image reference (optional)
