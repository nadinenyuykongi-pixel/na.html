document.addEventListener('DOMContentLoaded', function () {
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const products = Array.from(document.querySelectorAll('.product'));
    const cartCount = document.getElementById('cart-count');
    const emailForm = document.getElementById('email-signup');
    const contactForm = document.getElementById('contact-form');

    // modal elements (may or may not exist)
    const modal = document.getElementById('product-modal');
    const modalClose = document.getElementById('modal-close');
    const modalTitle = document.getElementById('modal-title');
    const modalPrice = document.getElementById('modal-price');
    const modalDesc = document.getElementById('modal-desc');
    const modalImg = document.getElementById('modal-img');
    const modalAdd = document.getElementById('modal-add');
    const modalThumbs = document.getElementById('modal-thumbs');

    // toast root
    let toastEl = document.getElementById('toast');
    const toastRoot = document.getElementById('toast-root');
    if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.id = 'toast';
        toastEl.className = 'toast';
        if (toastRoot) toastRoot.appendChild(toastEl); else document.body.appendChild(toastEl);
    }

    function showToast(msg, ms = 2200){
        toastEl.textContent = msg;
        toastEl.style.display = 'block';
        toastEl.classList.add('show');
        clearTimeout(toastEl._hide);
        toastEl._hide = setTimeout(()=>{ toastEl.classList.remove('show'); setTimeout(()=> toastEl.style.display='none',250); }, ms);
    }

    // persistent cart
    function getCart(){ return Number(localStorage.getItem('cartCount') || 0); }
    function setCart(n){ localStorage.setItem('cartCount', String(n)); if (cartCount) cartCount.textContent = n; }
    setCart(getCart());

    function updateCart(delta = 1){ const v = getCart() + delta; setCart(v); }

    // detailed cart storage with items
    function getCartItems(){ try{ return JSON.parse(localStorage.getItem('cartItems')||'[]') }catch(e){return []} }
    function setCartItems(items){ localStorage.setItem('cartItems', JSON.stringify(items)); renderCart(); }
    function renderCart(){
        const root = document.getElementById('cart-items');
        const totalEl = document.getElementById('cart-total');
        const items = getCartItems();
        if(!root) return;
        root.innerHTML = '';
        let total = 0;
        items.forEach((it, idx)=>{
            total += (it.price||0) * (it.qty||1);
            const div = document.createElement('div'); div.className='cart-item';
            div.innerHTML = `<img src="${it.img||''}" alt="${it.name||''}"><div style="flex:1"><div><strong>${it.name}</strong></div><div class=\"price\">$${it.price}</div><div class=\"qty-control\"><button data-idx=\"${idx}\" class=\"qty-decr\">-</button><span>${it.qty}</span><button data-idx=\"${idx}\" class=\"qty-incr\">+</button></div></div><button data-idx="${idx}" class="button" style="background:transparent;border:0;color:#c00">Remove</button>`;
            root.appendChild(div);
        });
        totalEl && (totalEl.textContent = '$' + total.toFixed(2));
    }

    function filterProducts(search = '', category = 'all') {
        const term = (search || '').trim().toLowerCase();
        products.forEach(p => {
            const name = (p.dataset.name || p.querySelector('h3')?.textContent || '').toLowerCase();
            const cats = (p.dataset.category || '').toLowerCase();
            const desc = (p.querySelector('.desc')?.textContent || '').toLowerCase();
            const matchesSearch = !term || name.includes(term) || cats.includes(term) || desc.includes(term);
            const matchesCategory = category === 'all' || cats.includes(category);
            p.style.display = (matchesSearch && matchesCategory) ? '' : 'none';
        });
    }

    // wire filters/search
    filterBtns.forEach(btn => btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        filterProducts(searchInput?.value, btn.dataset.filter);
    }));
    searchBtn?.addEventListener('click', () => { const active = document.querySelector('.filter-btn.active'); filterProducts(searchInput?.value, active ? active.dataset.filter : 'all'); });
    searchInput?.addEventListener('input', () => { const active = document.querySelector('.filter-btn.active'); filterProducts(searchInput.value, active ? active.dataset.filter : 'all'); });

    // delegation for add-to-cart and details
    document.addEventListener('click', (e) => {
        const t = e.target;
        if (t.closest && t.closest('.add-cart')){
            // add product object to cart items
            const card = t.closest('.product');
            const name = card.dataset.name || card.querySelector('h3')?.textContent || '';
            const price = Number(card.dataset.price || card.querySelector('.price')?.textContent?.replace('$','') || 0);
            const img = card.querySelector('img')?.src || '';
            const items = getCartItems();
            const existing = items.find(i=>i.name===name);
            if(existing){ existing.qty = (existing.qty||1)+1; } else { items.push({name,price,qty:1,img}); }
            setCartItems(items);
            setCart(items.reduce((s,i)=>s+i.qty,0));
            showToast('Added to cart');
        }
        if (t.closest && t.closest('.details-btn')){
            const card = t.closest('.product');
            if (!card) return;
            const name = card.dataset.name || card.querySelector('h3')?.textContent || '';
            const price = card.dataset.price ? ('$' + card.dataset.price) : card.querySelector('.price')?.textContent || '';
            const desc = card.querySelector('.desc')?.textContent || '';
            const img = card.querySelector('img')?.src || '';
            if (modal){
                modalTitle.textContent = name;
                modalPrice.textContent = price;
                modalDesc.textContent = desc;
                modalImg.src = img; modalImg.alt = name;
                // build thumbs from data-images if provided
                if (card.dataset.images){
                    const imgs = card.dataset.images.split(',').map(s=>s.trim()).filter(Boolean);
                    modalThumbs.innerHTML = '';
                    imgs.forEach((u,i)=>{
                        const im = document.createElement('img'); im.src = u; im.dataset.src = u; if(i===0) im.classList.add('active');
                        im.addEventListener('click', ()=>{ modalImg.src = im.dataset.src; modalThumbs.querySelectorAll('img').forEach(x=>x.classList.remove('active')); im.classList.add('active'); });
                        modalThumbs.appendChild(im);
                    });
                } else {
                    modalThumbs.innerHTML = '';
                }
                modal.classList.add('show'); modal.setAttribute('aria-hidden','false');
                modalAdd.dataset.product = name;
            } else {
                showToast(name + (price ? ' — ' + price : ''));
            }
        }
    });

    // modal controls
    modalClose?.addEventListener('click', ()=>{ modal.classList.remove('show'); modal.setAttribute('aria-hidden','true'); });
    modal?.addEventListener('click', (e)=>{ if (e.target === modal) { modal.classList.remove('show'); modal.setAttribute('aria-hidden','true'); } });
    document.addEventListener('keydown', (e)=>{ if (e.key === 'Escape' && modal?.classList.contains('show')) { modal.classList.remove('show'); modal.setAttribute('aria-hidden','true'); } });
    modalAdd?.addEventListener('click', ()=>{ updateCart(1); showToast('Added to cart'); modal.classList.remove('show'); modal.setAttribute('aria-hidden','true'); });

    // cart drawer open/close and rendering
    const cartDrawer = document.getElementById('cart-drawer');
    const openCartBtn = document.getElementById('open-cart');
    const closeCartBtn = document.getElementById('close-cart');
    const clearCartBtn = document.getElementById('clear-cart');
    const checkoutBtn = document.getElementById('checkout-btn');
    function openCart(){ cartDrawer?.classList.add('open'); cartDrawer?.setAttribute('aria-hidden','false'); renderCart(); }
    function closeCart(){ cartDrawer?.classList.remove('open'); cartDrawer?.setAttribute('aria-hidden','true'); }
    openCartBtn?.addEventListener('click', ()=> openCart());
    closeCartBtn?.addEventListener('click', ()=> closeCart());
    clearCartBtn?.addEventListener('click', ()=>{ localStorage.removeItem('cartItems'); setCartItems([]); setCart(0); showToast('Cart cleared'); });
    checkoutBtn?.addEventListener('click', ()=>{ localStorage.removeItem('cartItems'); setCartItems([]); setCart(0); closeCart(); showToast('Checkout complete (demo)'); });

    // handle qty change and remove
    document.addEventListener('click', (e)=>{
        const t = e.target;
        if(t.matches('.qty-incr')){ const idx = Number(t.dataset.idx); const items = getCartItems(); if(items[idx]){ items[idx].qty += 1; setCartItems(items); setCart(items.reduce((s,i)=>s+i.qty,0)); } }
        if(t.matches('.qty-decr')){ const idx = Number(t.dataset.idx); const items = getCartItems(); if(items[idx]){ items[idx].qty = Math.max(1, items[idx].qty-1); setCartItems(items); setCart(items.reduce((s,i)=>s+i.qty,0)); } }
        if(t.matches('.cart-item button') && t.textContent.trim()==='Remove'){ const idx = Number(t.dataset.idx); const items = getCartItems(); items.splice(idx,1); setCartItems(items); setCart(items.reduce((s,i)=>s+i.qty,0)); }
    });

    // forms
    function setFormStatus(form, message, type = 'success') {
        const status = form.querySelector('.form-status');
        if (!status) return;
        status.textContent = message;
        status.classList.remove('success', 'error');
        status.classList.add(type, 'visible');
    }

    function bindFormCounter(form) {
        const textarea = form.querySelector('textarea[name="message"]');
        const charCounter = form.querySelector('.char-counter');
        if (!textarea) return;

        function updateCounter() {
            const length = textarea.value.length;
            if (charCounter) charCounter.textContent = `${length}/500`;
        }

        textarea.addEventListener('input', () => {
            textarea.value = textarea.value.slice(0, 500);
            updateCounter();
            const status = form.querySelector('.form-status');
            if (status && status.classList.contains('visible')) {
                status.classList.remove('visible');
            }
        });
        updateCounter();
    }

    if (emailForm) {
        emailForm.addEventListener('submit', (e)=>{
            e.preventDefault();
            const input = emailForm.querySelector('input[name="email"]');
            if (input && /.+@.+\..+/.test(input.value)){
                input.value = '';
                setFormStatus(emailForm, 'Thanks — you are subscribed!', 'success');
                showToast('Thanks — subscribed');
            } else {
                setFormStatus(emailForm, 'Please enter a valid email address.', 'error');
                showToast('Please enter a valid email');
            }
        });
    }
    function bindContactForm(form) {
        const textarea = form.querySelector('textarea[name="message"]');
        bindFormCounter(form);

        form.addEventListener('submit', (e)=>{
            e.preventDefault();
            const email = form.querySelector('input[type=email]')?.value;
            const name = form.querySelector('input[type=text]')?.value;
            const msg = textarea?.value;
            if (!email || !name || !msg || !msg.trim()){
                setFormStatus(form, 'Please fill in all fields before sending.', 'error');
                showToast('Please fill all fields');
                return;
            }
            form.reset();
            const status = form.querySelector('.form-status');
            if (status) status.classList.remove('visible');
            if (textarea) {
                textarea.value = '';
                const counter = form.querySelector('.char-counter');
                if (counter) counter.textContent = '0/500';
            }
            setFormStatus(form, 'Message sent successfully — we will reply soon!', 'success');
            showToast('Message sent — we will reply soon');

            const modalSuccess = document.querySelector('.modal-success-state');
            const modalForm = document.querySelector('.modal-form-state');
            if (modalSuccess && modalForm) {
                modalForm.classList.remove('active');
                modalSuccess.classList.add('active');
            }
        });
    }

    if (contactForm){
        bindContactForm(contactForm);
    }

    const contactModal = document.getElementById('contact-modal');
    const openContactModalBtns = document.querySelectorAll('.open-contact-modal');
    const closeContactModalBtn = document.querySelector('.close-contact-modal');
    const modalContactForm = document.getElementById('contact-form-modal');
    const contactNavLink = document.querySelector('.nav-contact-link');
    const closeSuccessModalBtn = document.querySelector('.close-success-modal');
    const sendAnotherBtn = document.querySelector('.send-another-btn');
    const modalSuccess = document.querySelector('.modal-success-state');
    const modalFormState = document.querySelector('.modal-form-state');

    if (modalContactForm) bindContactForm(modalContactForm);

    function resetModalFlow() {
        if (modalSuccess) modalSuccess.classList.remove('active');
        if (modalFormState) modalFormState.classList.add('active');
        const form = document.getElementById('contact-form-modal');
        if (form) {
            form.reset();
            const status = form.querySelector('.form-status');
            if (status) {
                status.textContent = '';
                status.classList.remove('visible', 'success', 'error');
            }
            const counter = form.querySelector('.char-counter');
            if (counter) counter.textContent = '0/500';
        }
    }

    function openContactModal(){
        resetModalFlow();
        contactModal?.classList.add('open');
        contactModal?.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeContactModal(){
        contactModal?.classList.remove('open');
        contactModal?.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        resetModalFlow();
    }

    openContactModalBtns.forEach((btn) => btn.addEventListener('click', openContactModal));
    closeContactModalBtn?.addEventListener('click', closeContactModal);
    closeSuccessModalBtn?.addEventListener('click', closeContactModal);
    sendAnotherBtn?.addEventListener('click', () => {
        if (modalSuccess) modalSuccess.classList.remove('active');
        if (modalFormState) modalFormState.classList.add('active');
        const form = document.getElementById('contact-form-modal');
        if (form) form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    contactModal?.addEventListener('click', (e) => {
        if (e.target === contactModal) closeContactModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && contactModal?.classList.contains('open')) closeContactModal();
    });
    contactNavLink?.addEventListener('click', (e) => {
        e.preventDefault();
        openContactModal();
        const contactsSection = document.getElementById('contacts');
        if (contactsSection) contactsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // initial
    filterProducts('', 'all');
    renderCart();

    // build category filter options from products
    const catSelect = document.getElementById('category-filter');
    if(catSelect){
        const cats = Array.from(new Set(products.map(p=> (p.dataset.category||'').split(',').map(s=>s.trim()).flat()).flat())).filter(Boolean);
        cats.forEach(c=>{ const o = document.createElement('option'); o.value = c; o.textContent = c; catSelect.appendChild(o); });
        catSelect.addEventListener('change', ()=> filterProducts(searchInput?.value, catSelect.value || 'all'));
    }

    // sort select
    const sortSelect = document.getElementById('sort-select');
    if(sortSelect){
        sortSelect.addEventListener('change', ()=>{
            const v = sortSelect.value;
            const container = document.querySelector('.products');
            const list = products.slice();
            if(v==='price-asc') list.sort((a,b)=>Number(a.dataset.price||0)-Number(b.dataset.price||0));
            else if(v==='price-desc') list.sort((a,b)=>Number(b.dataset.price||0)-Number(a.dataset.price||0));
            else if(v==='name-asc') list.sort((a,b)=>(a.dataset.name||'').localeCompare(b.dataset.name||''));
            container.innerHTML = '';
            list.forEach(n=> container.appendChild(n));
        });
    }
});
