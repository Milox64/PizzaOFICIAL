document.addEventListener('DOMContentLoaded', function(){
  const toggle = document.getElementById('nirvabot-toggle');
  const container = document.getElementById('nirvabot-container');
  const closeBtn = document.getElementById('nirvabot-close');
  const sendBtn = document.getElementById('nirvabot-send');
  const input = document.getElementById('nirvabot-input');
  const messages = document.getElementById('nirvabot-messages');

 // Note: quick action buttons removed — interaction now via typed input only.
  if(messages && messages.parentNode){
    const note = document.createElement('div');
    note.className = 'nirva-note';
    note.textContent = 'Puedes usar los botones que aparecen durante la conversación o escribir tu respuesta.';
    messages.parentNode.insertBefore(note, messages);
  }

  if(!toggle || !container) return;

  function openBot(){
    container.classList.add('open');
    container.setAttribute('aria-hidden','false');
    input && input.focus();

    if(!container.dataset.greeted){
      container.dataset.greeted = '1';
      presentOptions('¡Hola! Soy NirvaBot, tu asistente en Pizzas Nirvana. ¿Qué necesitas?',);
    }
  }
  function closeBot(){
    container.classList.remove('open');
    container.setAttribute('aria-hidden','true');
  }

  toggle.addEventListener('click', function(){
    if(container.classList.contains('open')) closeBot(); else openBot();
  });

  closeBtn && closeBtn.addEventListener('click', closeBot);

  function addMessage(text, fromBot){
    const d = document.createElement('div');
    d.className = 'nirva-msg ' + (fromBot ? 'nirva-bot' : 'nirva-user');
    d.textContent = text;
    messages.appendChild(d);
    messages.scrollTop = messages.scrollHeight;
  }

  function botReply(userText){
    // Simple canned replies; supports accented and non-accented keywords
    const t = (userText || '').toLowerCase();
    if(/m(en|é)u|pizzas|bebidas|paquetes/.test(t)){
      return 'Aquí tienes algunas opciones del menú:\n- Pizza Hawaiana $12.99\n- Pizza Pepperoni $13.99\n- Pizza Vegetariana $11.99\nVisita la página "Pizzas" para ver más.';
    }
    if(/pedid|comprar|agregar/.test(t)) return 'Si quieres agregar un producto, usa el botón "Agregar" en la tarjeta del producto.';
    if(/recomend|recomendaci[oó]n|sugerencia|recomiend/.test(t)){
      return 'Recomendación rápida: Prueba la Pizza Suprema si te gusta mucho sabor y toppings mixtos. Para una opción ligera, la Pizza Margarita es perfecta. ¿Quieres ver detalles del menú?';
    }
    if(/soport|t[eé]cnico|problema|ayuda/.test(t)){
      return 'Soporte técnico: Puedes llamarnos al +52 123 456 7890 o escribir a soporte@nirvana-pizzas.local. Describe el problema (pedido, pago, sitio) y te ayudaremos.';
    }
    if(/horari|hora/.test(t)) return 'Abrimos todos los días de 10:00 a 23:00.';
    if(/ubicaci[oó]n|direcci[oó]n|donde/.test(t)) return 'Nos encuentras en Av. López Mateos 123, CDMX.';
    if(/gracias|ok|vale/.test(t)) return '¡De nada! ¿Algo más en lo que te pueda ayudar?';
    return 'Lo siento, no entendí. Usa las opciones rápidas o escribe "menú".';
  }

  let state = 'idle'; 
  let currentOrder = null; 
  let customerName = '';
  let customerAddress = '';
  let lastOptions = null; 
  const menu = {
    'pizza hawaiana': 12.99,
    'pizza pepperoni': 13.99,
    'pizza vegetariana': 11.99,
    'pizza margarita': 10.99,
    'pizza cuatro quesos': 14.99,
    'pizza suprema': 16.99,
    'coca-cola': 2.99,
    'sprite': 3.49
  };

  // rotating recommendations
  const recommendations = [
    'Prueba la Pizza Suprema: mucha carne y sabores intensos.',
    'Si buscas algo clásico, la Pizza Margarita siempre funciona.',
    'Para una opción vegetariana, la Pizza Vegetariana es excelente.',
    '¿Antojo de algo diferente? La Pizza Cuatro Quesos es deliciosa.',
    'Combínala con una Coca-Cola fría para el toque perfecto.'
  ];
  let recIndex = 0;

  function getRecommendation(){
    const rec = recommendations[recIndex % recommendations.length];
    recIndex = (recIndex + 1) % recommendations.length;
    addMessage(rec, true);
  }

  function presentOptions(question, options){
    // present question and list options as plain text (no buttons)
    addMessage(question, true);
    lastOptions = Array.isArray(options) ? options.slice() : null;
      const wrap = document.createElement('div');
      wrap.className = 'nirva-quick';
      if(Array.isArray(options) && options.length){
        options.forEach((opt, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = (opt.label && opt.label.toString()) || opt.toString();
          b.addEventListener('click', function(){
            addMessage((opt.label && opt.label.toString()) || opt.toString(), false);
            setTimeout(()=> routeOption(opt.value || opt.label || opt), 250);
          });
          wrap.appendChild(b);
        });
        messages.appendChild(wrap);
        messages.scrollTop = messages.scrollHeight;
      }
  }

  function routeOption(value){
    let v = (value||'').toString().toLowerCase();
    // if user typed a number and we have lastOptions, map it
    if(/^[0-9]+$/.test(v) && lastOptions && lastOptions.length){
      const idx = parseInt(v,10) - 1;
      if(idx >= 0 && idx < lastOptions.length){
        const mapped = lastOptions[idx].value || lastOptions[idx].label || lastOptions[idx];
        v = (mapped||'').toString().toLowerCase();
      }
    }
    if(state === 'awaiting_name'){
      // capture name
      customerName = (value||'').toString();
      addMessage('Encantado, ' + customerName + '. ¿Qué pizza buscas?', true);
      state = 'awaiting_item';
      presentOptions('¿Qué ítem deseas pedir? Elige una opción o escribe el nombre.', Object.keys(menu).slice(0,6).map(k=>({label: capitalizeWords(k), value:k})) );
      return;
    }
    if(state === 'awaiting_item'){
      // treat as item selection
      handleItemSelection(value);
      return;
    }
    if(state === 'awaiting_quantity'){
      handleQuantitySelection(value);
      return;
    }
    if(state === 'awaiting_confirm'){
      handleConfirmSelection(value);
      return;
    }
    // main routing
    if(v === 'menu' || v === 'menú'){
      renderMenu();
      state = 'idle';
      return;
    }
    if(v === 'pedido'){
      // start order flow: ask name first
      state = 'awaiting_name';
      currentOrder = {item:null, price:0, qty:0};
      customerName = '';
      customerAddress = '';
      addMessage('Perfecto. Antes de pedir, ¿cuál es tu nombre?', true);
      // allow typing name or choose to remain anonymous
      return;
    }
    if(v === 'recomendacion'){
      getRecommendation();
      return;
    }
    if(v === 'soporte'){
      state = 'idle';
      addMessage('Soporte técnico: ¿Cuál es tu duda?', true);
      return;
    }
    if(v === 'horario'){
      addMessage('Abrimos todos los días de 10:00 a 23:00.', true);
      return;
    }
    if(v === 'ubicacion' || v === 'ubicación'){
      addMessage('Nos encuentras en Av. López Mateos 123, CDMX.', true);
      return;
    }
    if(v === 'gracias'){
      addMessage('¡De nada! Si necesitas algo más, dime.', true);
      return;
    }
    // fallback
    addMessage(botReply(value), true);
  }

  function capitalizeWords(s){
    return s.split(' ').map(w=> w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
  }

  function renderMenu(){
    const items = Object.keys(menu);
    addMessage('Menú disponible (escribe el nombre exacto o el número):', true);
    // prepare lastOptions mapping for numeric selection
    lastOptions = items.map((k,i)=> ({ label: (i+1) + '. ' + capitalizeWords(k) + ' - $' + menu[k].toFixed(2), value: k }));
    // list menu items as numbered lines
    const lines = lastOptions.map(o=> o.label).join('\n');
    addMessage(lines, true);
    addMessage('Escribe el nombre del ítem o el número para pedirlo.', true);
  }

  function handleItemSelection(value){
    const v = (value||'').toString().toLowerCase();
    if(menu[v]){
      currentOrder.item = capitalizeWords(v);
      currentOrder.price = menu[v];
      state = 'awaiting_quantity';
      presentOptions('¿Cantidad? (1-10)', Array.from({length:10},(_,i)=>({label:String(i+1), value:String(i+1)})).concat([{label:'Más de 10', value:'more10'}]));
    } else {
      // maybe user typed an item name
      const typed = v.replace(/\s+/g,' ');
      if(menu[typed]){
        currentOrder.item = capitalizeWords(typed);
        currentOrder.price = menu[typed];
        state = 'awaiting_quantity';
        presentOptions('¿Cantidad? (1-10)', Array.from({length:10},(_,i)=>({label:String(i+1), value:String(i+1)})).concat([{label:'Más de 10', value:'more10'}]));
      } else {
        addMessage('¡Ups! No encuentro ese ítem. Elige del menú.', true);
        renderMenu();
      }
    }
  }

  function handleQuantitySelection(value){
    const v = (''+value).toLowerCase();
    if(v === 'more10' || Number(v) > 10){
      currentOrder.qty = Number(v) > 0 ? Number(v) : 11;
      addMessage('¡Wow, fiesta! ¿Confirmas que quieres ' + currentOrder.qty + ' unidades de ' + currentOrder.item + '?', true);
      state = 'awaiting_confirm';
      presentOptions('¿Confirmar pedido?', [{label:'Sí', value:'yes'},{label:'No', value:'no'}]);
      return;
    }
    const n = parseInt(v,10);
    if(isNaN(n) || n < 1){
      addMessage('¡Ups! Elige una cantidad válida (1-10).', true);
      presentOptions('¿Cantidad? (1-10)', Array.from({length:10},(_,i)=>({label:String(i+1), value:String(i+1)})).concat([{label:'Más de 10', value:'more10'}]));
      return;
    }
    currentOrder.qty = n;
    const total = (currentOrder.price * currentOrder.qty).toFixed(2);
    addMessage('Total: $' + total, true);
    // ask for delivery address next
    state = 'awaiting_address';
    addMessage('¿Cuál es la dirección de entrega?', true);
  }

  function handleConfirmSelection(value){
    const v = (value||'').toString().toLowerCase();
    if(v === 'yes' || v === 'sí' || v === 'si'){
      const total = (currentOrder.price * currentOrder.qty).toFixed(2);
      addMessage('¡Listo, ' + (customerName || 'cliente') + '! Total $' + total + '. Entrega en: ' + (customerAddress || 'no indicada') + '.', true);
      addMessage('Tu pedido: ' + currentOrder.qty + ' x ' + currentOrder.item, true);
      // reset
      state = 'idle';
      currentOrder = null;
      customerName = '';
      customerAddress = '';
    } else {
      addMessage('Pedido cancelado. Volviendo al menú.', true);
      state = 'idle';
      currentOrder = null;
      renderMenu();
    }
  }

  // handle address capture if in awaiting_address
  // we allow address via typed input or button
  // integrate into sendMessage routing


  // Re-enable manual sending: attach handlers for button and Enter
  function sendMessage(){
    if(!input) return;
    const v = input.value.trim();
    if(!v) return;
    // route typed input depending on state
    if(state === 'awaiting_name'){
      addMessage(v, false);
      input.value = '';
      routeOption(v);
      return;
    }
    if(state === 'awaiting_item'){
      addMessage(v, false);
      input.value = '';
      handleItemSelection(v);
      return;
    }
    if(state === 'awaiting_quantity'){
      addMessage(v, false);
      input.value = '';
      handleQuantitySelection(v);
      return;
    }
    if(state === 'awaiting_confirm'){
      addMessage(v, false);
      input.value = '';
      handleConfirmSelection(v);
      return;
    }
    if(state === 'awaiting_address'){
      // capture address
      customerAddress = v;
      addMessage(v, false);
      input.value = '';
      // now show total and ask confirmation
      const total = (currentOrder.price * currentOrder.qty).toFixed(2);
      addMessage('Total: $' + total, true);
      state = 'awaiting_confirm';
      presentOptions('¿Confirmar pedido?', [{label:'Sí', value:'yes'},{label:'No', value:'no'}]);
      return;
    }
    // default free-text behavior
    addMessage(v, false);
    input.value = '';
    setTimeout(()=>{
      addMessage(botReply(v), true);
    }, 600);
  }

  if(sendBtn){
    sendBtn.addEventListener('click', sendMessage);
  }
  if(input){
    input.removeAttribute('disabled');
    input.removeAttribute('aria-disabled');
    input.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); sendMessage(); } });
  }

  // ensure container starts hidden
  container.setAttribute('aria-hidden','true');
});
