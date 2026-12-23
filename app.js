// Nasiya Tovar — Supabase autentifikatsiyasi va vaqtinchalik savatcha.
const SUPABASE_URL = "https://atznwykufslnckyabnwa.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_yeTxL50ebJWwvdritmuJMQ_NkPUgjnN";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const money = n => new Intl.NumberFormat("uz-UZ").format(n) + " so‘m";
const $ = id => document.getElementById(id);
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
let products = load("nt_products_v2", []);
let cart = load("nt_cart_v2", []);
let activeCategory = "Barchasi";
const save = () => { localStorage.setItem("nt_products_v2", JSON.stringify(products)); localStorage.setItem("nt_cart_v2", JSON.stringify(cart)); };
function escapeHtml(s="") { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function toast(message) { const el=$("toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2800); }
function authMessage(message, error=false) { const el=$("authMessage"); el.textContent=message; el.classList.remove("hidden"); el.style.borderColor=error?"#e6b8b3":"#efdfb9"; }
function getCategories(){return ["Barchasi",...new Set(products.map(p=>p.category).filter(Boolean))];}
function renderCategories(){
  $("categoryRow").innerHTML=products.length?getCategories().map(c=>`<button class="category-chip ${c===activeCategory?"active":""}" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join(""):"";
  document.querySelectorAll("[data-category]").forEach(b=>b.addEventListener("click",()=>{activeCategory=b.dataset.category;renderCategories();renderProducts();}));
}
function renderProducts(){
  const q=$("searchInput").value.trim().toLowerCase();
  const filtered=products.filter(p=>(activeCategory==="Barchasi"||p.category===activeCategory)&&(`${p.name} ${p.category} ${p.description||""}`).toLowerCase().includes(q));
  $("productGrid").innerHTML=filtered.map(p=>`<article class="product-card"><div class="product-visual">${p.image?`<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" onerror="this.remove()">`:`<div class="product-placeholder">${p.emoji||"📦"}</div>`}<span class="product-tag">Mavjud</span></div><div class="product-info"><div class="product-category">${escapeHtml(p.category)}</div><h3>${escapeHtml(p.name)}</h3><div class="product-desc">${escapeHtml(p.description||"")}</div><div class="product-bottom"><span class="price">${money(Number(p.price)||0)}</span><button class="add-btn" data-add="${p.id}" aria-label="Savatchaga qo‘shish">+</button></div></div></article>`).join("");
  $("emptyState").classList.toggle("hidden",filtered.length>0);
  if(products.length&&!filtered.length){$("emptyState").querySelector("h3").textContent="Mahsulot topilmadi";$("emptyState").querySelector("p").textContent="Boshqa nom bilan qidirib ko‘ring yoki boshqa kategoriyani tanlang.";}
  else if(!products.length){$("emptyState").querySelector("h3").textContent="Mahsulotlar tez orada joylanadi";$("emptyState").querySelector("p").textContent="Hozircha katalog bo‘sh. Yangi mahsulotlar qo‘shilganda shu yerda ko‘rinadi.";}
  document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>addToCart(Number(b.dataset.add))));
}
function addToCart(id){const p=products.find(x=>x.id===id);if(!p)return;const line=cart.find(x=>x.id===id);if(line)line.qty++;else cart.push({id,qty:1});save();renderCart();toast("Mahsulot savatchaga qo‘shildi");}
function changeQty(id,delta){const line=cart.find(x=>x.id===id);if(!line)return;line.qty+=delta;if(line.qty<=0)cart=cart.filter(x=>x.id!==id);save();renderCart();}
function renderCart(){
  $("cartCount").textContent=cart.reduce((s,x)=>s+x.qty,0);
  const lines=cart.map(x=>({...x,product:products.find(p=>p.id===x.id)})).filter(x=>x.product);
  $("cartItems").innerHTML=lines.length?lines.map(x=>`<div class="cart-line"><div><b>${escapeHtml(x.product.name)}</b><small>${money(x.product.price)} × ${x.qty}</small></div><div class="quantity"><button data-qty="${x.id}" data-delta="-1">−</button><b>${x.qty}</b><button data-qty="${x.id}" data-delta="1">+</button></div></div>`).join(""):`<div class="empty-state"><h3>Savatchangiz bo‘sh</h3><p>Katalogdan mahsulot tanlang.</p></div>`;
  $("cartTotal").textContent=money(lines.reduce((s,x)=>s+x.product.price*x.qty,0));
  document.querySelectorAll("[data-qty]").forEach(b=>b.addEventListener("click",()=>changeQty(Number(b.dataset.qty),Number(b.dataset.delta))));
}
function openPanel(id){$("overlay").classList.remove("hidden");if(id==="cartDrawer")$(id).classList.add("open");else $(id).classList.remove("hidden");}
function closePanels(){$("overlay").classList.add("hidden");$("cartDrawer").classList.remove("open");$("accountModal").classList.add("hidden");}
function renderAll(){renderCategories();renderProducts();renderCart();}
function setAuthView(user){
  $("authForms").classList.toggle("hidden",!!user);
  $("signedInPanel").classList.toggle("hidden",!user);
  if(user)$("signedInEmail").textContent=`Tizimga kirdingiz: ${user.email||"email ko‘rsatilmagan"}`;
}
async function refreshAuth(){
  const {data:{session}}=await supabaseClient.auth.getSession();
  setAuthView(session?.user||null);
}
$("cartBtn").addEventListener("click",()=>openPanel("cartDrawer"));
$("accountBtn").addEventListener("click",()=>{authMessage("");openPanel("accountModal");refreshAuth();});
$("overlay").addEventListener("click",closePanels);
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closePanels));
$("searchInput").addEventListener("input",renderProducts);
$("menuToggle").addEventListener("click",()=>$("mainNav").classList.toggle("show"));
$("checkoutBtn").addEventListener("click",()=>toast("Buyurtma berish tizimi keyingi bosqichda ulanadi."));
$("signupForm").addEventListener("submit",async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);const email=String(f.get("email")).trim();const password=String(f.get("password"));
  const {data,error}=await supabaseClient.auth.signUp({
    email,password,
    options:{emailRedirectTo:"https://mirziyodxonnosirov1008-sudo.github.io/Nasiya-Tovar/",data:{full_name:String(f.get("full_name")).trim(),phone:String(f.get("phone")).trim()}}
  });
  if(error){authMessage(error.message,true);return;}
  if(data.session){authMessage("Akkaunt yaratildi va tizimga kirdingiz.");setAuthView(data.user);}
  else authMessage("Ro‘yxatdan o‘tish muvaffaqiyatli! Gmail pochtangizni ochib, tasdiqlash havolasini bosing.");
  e.currentTarget.reset();
});
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);
  const {data,error}=await supabaseClient.auth.signInWithPassword({email:String(f.get("email")).trim(),password:String(f.get("password"))});
  if(error){authMessage(error.message,true);return;}
  authMessage("Tizimga muvaffaqiyatli kirdingiz.");setAuthView(data.user);e.currentTarget.reset();
});
$("signOutBtn").addEventListener("click",async()=>{
  const {error}=await supabaseClient.auth.signOut();
  if(error){authMessage(error.message,true);return;}
  setAuthView(null);authMessage("Akkauntdan chiqdingiz.");
});
$("year").textContent=new Date().getFullYear();
renderAll();
refreshAuth();
supabaseClient.auth.onAuthStateChange((_event,session)=>setAuthView(session?.user||null));
