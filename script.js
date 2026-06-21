// ==========================================
// KONFIGURASI UTAMA (Ubah di sini sesuai kebutuhan)
// ==========================================
const CSV_URL = 'https://docs.google.com/spreadsheets/d/11SqfOFS4rsXiAlKS9hToqp_yFcs3AsgxPU8_EDYjf5A/export?format=csv';
const NOMOR_WHATSAPP = '6285828130571'; // FIXED: Tanda petik dilengkapi & format diganti ke 62

// State Keranjang Belanja
let dataMenu = [];
let keranjang = {};

// 1. OTOMATIS DETEKSI NOMOR MEJA DARI LINK URL
const urlParams = new URLSearchParams(window.location.search);
const nomorMeja = urlParams.get('meja') || 'Umum';
document.getElementById('display-meja').innerText = `Meja ${nomorMeja}`;

// 2. SEDOT DATA DARI GOOGLE SHEETS
async function ambilDataMenu() {
    try {
        const response = await fetch(CSV_URL);
        const dataTeks = await response.text();
        
        // Parsing CSV sederhana ke Array Object
        const baris = dataTeks.split('\n').filter(b => b.trim() !== '');
        dataMenu = [];
        
        for (let i = 1; i < baris.length; i++) {
            const kolom = baris[i].split(',');
            if (kolom.length >= 5) {
                dataMenu.push({
                    id: kolom[0].trim(),
                    nama: kolom[1].trim(),
                    harga: parseInt(kolom[2].trim()) || 0,
                    foto: kolom[3].trim(),
                    status: kolom[4].trim()
                });
            }
        }
        
        tampilkanMenuKeLayar();
    } catch (error) {
        console.error('Gagal mengambil data:', error);
        document.getElementById('loading-state').innerHTML = `
            <p class="text-rose-500 text-sm font-semibold"><i class="fa-solid fa-triangle-exclamation"></i> Gagal memuat menu.</p>
        `;
    }
}

// 3. GENERATE TAMPILAN MENU
function tampilkanMenuKeLayar() {
    const container = document.getElementById('menu-container');
    const loadingState = document.getElementById('loading-state');
    
    container.innerHTML = '';
    loadingState.classList.add('hidden');
    container.classList.remove('hidden');

    dataMenu.forEach(item => {
        const isHabis = item.status.toLowerCase() === 'habis';
        
        const card = document.createElement('div');
        card.className = `bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden relative shadow-lg group transition-all ${isHabis ? 'opacity-60' : ''}`;
        card.id = `card-${item.id}`;

        card.innerHTML = `
            <div class="flex items-center p-3 gap-4">
                <img src="${item.foto}" alt="${item.nama}" class="w-20 h-20 object-cover rounded-xl flex-shrink-0 bg-slate-800">
                <div class="flex-grow">
                    <h3 class="font-bold text-slate-100 text-base line-clamp-1">${item.nama}</h3>
                    <p class="text-amber-500 font-black text-sm mt-1">Rp ${item.harga.toLocaleString('id-ID')}</p>
                    ${isHabis ? '<span class="inline-block bg-rose-500/10 text-rose-500 text-[10px] font-bold px-2 py-0.5 rounded-full mt-2 border border-rose-500/20">Habis</span>' : ''}
                </div>
            </div>

            <div id="overlay-${item.id}" class="absolute inset-0 bg-slate-950/95 backdrop-blur-sm flex items-center justify-between px-6 opacity-0 pointer-events-none transition-all duration-200 translate-y-2">
                <button onclick="aksiBatal('${item.id}', event)" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2.5 px-5 rounded-xl text-xs active:scale-95 transition-transform">
                    <i class="fa-solid fa-xmark mr-1"></i> Tidak
                </button>
                <div class="text-center">
                    <p class="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Tambahkan?</p>
                    <p class="text-xs font-bold text-amber-500 max-w-[120px] truncate">${item.nama}</p>
                </div>
                <button onclick="aksiBeli('${item.id}', '${item.nama}', ${item.harga}, event)" class="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black py-2.5 px-5 rounded-xl text-xs active:scale-95 transition-transform">
                    <i class="fa-solid fa-check mr-1"></i> Beli
                </button>
            </div>
        `;

        if (!isHabis) {
            card.addEventListener('click', () => {
                document.querySelectorAll('[id^="overlay-"]').forEach(el => {
                    el.classList.add('opacity-0', 'pointer-events-none', 'translate-y-2');
                });
                const overlay = document.getElementById(`overlay-${item.id}`);
                overlay.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-2');
            });
        }

        container.appendChild(card);
    });
}

// 4. LOGIKA TOMBOL AKSI (BELI & BATAL)
function aksiBatal(id, event) {
    event.stopPropagation();
    const overlay = document.getElementById(`overlay-${id}`);
    overlay.classList.add('opacity-0', 'pointer-events-none', 'translate-y-2');
}

// 5. TAMBAH ITEM KE KERANJANG
function aksiBeli(id, nama, harga, event) {
    event.stopPropagation();
    if (keranjang[id]) {
        keranjang[id].qty += 1;
    } else {
        keranjang[id] = { nama, harga, qty: 1 };
    }
    aksiBatal(id, event);
    updateKeranjangSistem();
}

// 6. UPDATE TAMPILAN FLOATING CART
function updateKeranjangSistem() {
    let totalItems = 0;
    let totalBiaya = 0;

    for (let id in keranjang) {
        totalItems += keranjang[id].qty;
        totalBiaya += keranjang[id].harga * keranjang[id].qty;
    }

    const floatingCart = document.getElementById('floating-cart');
    document.getElementById('cart-count').innerText = totalItems;
    document.getElementById('cart-total').innerText = `Rp ${totalBiaya.toLocaleString('id-ID')}`;

    if (totalItems > 0) {
        floatingCart.classList.remove('translate-y-24', 'opacity-0', 'pointer-events-none');
    } else {
        floatingCart.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
    }
}

// 7. MANAJEMEN MODAL / POPUP WINDOWS
function bukaKeranjang() {
    const listContainer = document.getElementById('cart-items-list');
    let totalBiaya = 0;
    listContainer.innerHTML = '';

    for (let id in keranjang) {
        const item = keranjang[id];
        totalBiaya += item.harga * item.qty;

        const row = document.createElement('div');
        row.className = 'flex justify-between items-center bg-slate-950 p-3 rounded-xl border border-slate-800';
        row.innerHTML = `
            <div>
                <h4 class="font-bold text-sm text-slate-200">${item.nama}</h4>
                <p class="text-xs text-slate-400 mt-0.5">Rp ${item.harga.toLocaleString('id-ID')} x ${item.qty}</p>
            </div>
            <div class="flex items-center gap-2">
                <button onclick="ubahQty('${id}', -1)" class="bg-slate-800 text-slate-200 w-7 h-7 rounded-lg text-xs font-bold active:scale-90">-</button>
                <span class="text-sm font-bold px-1 w-4 text-center">${item.qty}</span>
                <button onclick="ubahQty('${id}', 1)" class="bg-slate-800 text-slate-200 w-7 h-7 rounded-lg text-xs font-bold active:scale-90">+</button>
            </div>
        `;
        listContainer.appendChild(row);
    }

    document.getElementById('modal-cart-total').innerText = `Rp ${totalBiaya.toLocaleString('id-ID')}`;
    const modal = document.getElementById('modal-keranjang');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function tutupKeranjang() {
    const modal = document.getElementById('modal-keranjang');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function ubahQty(id, perubahan) {
    if (!keranjang[id]) return;
    keranjang[id].qty += perubahan;
    if (keranjang[id].qty <= 0) {
        delete keranjang[id];
    }
    updateKeranjangSistem();
    if (Object.keys(keranjang).length === 0) {
        tutupKeranjang();
    } else {
        bukaKeranjang();
    }
}

function prosesKePembayaran() {
    tutupKeranjang();
    const modalQris = document.getElementById('modal-qris');
    modalQris.classList.remove('hidden');
    modalQris.classList.add('flex');
}

function tutupQris() {
    const modalQris = document.getElementById('modal-qris');
    modalQris.classList.add('hidden');
    modalQris.classList.remove('flex');
}

// 8. TEMBAK NOTIFIKASI NOTA KE WHATSAPP KASIR
function kirimKeWhatsApp() {
    let teksNota = `*Daftar Pesanan Baru (Meja: ${nomorMeja})*\n`;
    teksNota += `-------------------------------------------\n`;
    
    let totalBiaya = 0;
    for (let id in keranjang) {
        const item = keranjang[id];
        const subtotal = item.harga * item.qty;
        totalBiaya += subtotal;
        teksNota += `• ${item.nama} (x${item.qty}) -> Rp ${subtotal.toLocaleString('id-ID')}\n`;
    }
    
    teksNota += `-------------------------------------------\n`;
    teksNota += `*Total Pembayaran: Rp ${totalBiaya.toLocaleString('id-ID')}*\n\n`;
    teksNota += `_Saya sudah melakukan scan QRIS. Berikut saya lampirkan bukti transfernya:_`;

    const linkWA = `https://api.whatsapp.com/send?phone=${NOMOR_WHATSAPP}&text=${encodeURIComponent(teksNota)}`;
    
    keranjang = {};
    updateKeranjangSistem();
    tutupQris();

    window.location.href = linkWA;
}

window.onload = ambilDataMenu;
