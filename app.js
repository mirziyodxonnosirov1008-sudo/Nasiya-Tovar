const starterProducts = [
  {id:1,name:"Zamonaviy elektr choynak",category:"Maishiy texnika",price:189000,description:"Kundalik foydalanish uchun qulay va ixcham tanlov.",emoji:"♨️",image:""},
  {id:2,name:"Uy uchun qulay kreslo",category:"Mebel",price:1250000,description:"Xonadoningiz uchun shinam va chiroyli yechim.",emoji:"🪑",image:""},
  {id:3,name:"Simsiz quloqchin",category:"Elektronika",price:275000,description:"Musiqa va qo‘ng‘iroqlar uchun qulay hamroh.",emoji:"🎧",image:""},
  {id:4,name:"Oshxona to‘plami",category:"Uy jihozlari",price:320000,description:"Oshxonangiz uchun kerakli buyumlar jamlanmasi.",emoji:"🍽️",image:""}
];
const money = n => new Intl.NumberFormat("uz-UZ").format(n) + " so‘m";
let products = load("nt_products", starterProducts);
let cart = load("nt_cart", []);
let activeCategory = "Barchasi";
const $ = id => document.getElementById(id);
function load(key, fallback){try{const v=JSON.parse(localStorage.getItem(key));return v ?? fallback}catch{return fallback}}
function save(){localStorage.setItem("nt_products",JSON.stringify(products));localStorage.setItem("nt_cart",JSON.stringify(cart))}
function showToast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function categories(){return ["Barchasi",...new Set(products.map(p=>p.category).filter(Boolean))]}
function renderCategories(){
  $("categoryRow").innerHTML=categories().map(c=>`<button class="category-chip ${c===activeCategory?"active":""}" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("");
  document.querySelectorAll("[data-category]").forEach(b=>b.addEventListener("click",()=>{activeCategory=b.dataset.category;renderCategories();renderProducts()}));
}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderProducts(){
  const q=$("searchInput").value.trim().toLowerCase();
  const filtered=products.filter(p=>(activeCategory==="Barchasi"||p.category===activeCategory)&&(`${p.name} ${p.category} ${p.description||""}`).toLowerCase().includes(q));
  $("productGrid").innerHTML=filtered.map(p=>`<article class="product-card"><div class="product-visual">${p.image?`<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" onerror="this.remove()">`:`<div class="product-placeholder">${p.emoji||"📦"}</div>`}<span class="product-tag">Mavjud</span></div><div class="product-info"><div class="product-category">${escapeHtml(p.category)}</div><h3>${escapeHtml(p.name)}</h3><div class="product-desc">${escapeHtml(p.description||"")}</div><div class="product-bottom"><span class="price">${money(Number(p.price)||0)}</span><button class="add-btn" data-add="${p.id}" aria-label="Savatchaga qo‘shish">+</button></div></div></article>`).join("");
  $("emptyState").classList.toggle("hidden",filtered.length>0);
  document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>addToCart(Number(b.dataset.add))));
}
function addToCart(id){const p=products.find(x=>x.id===id);if(!p)return;const line=cart.find(x=>x.id===id);if(line)line.qty++;else cart.push({id,qty:1});save();renderCart();showToast("Mahsulot savatchaga qo‘shildi")}
function changeQty(id,delta){const line=cart.find(x=>x.id===id);if(!line)return;line.qty+=delta;if(line.qty<=0)cart=cart.filter(x=>x.id!==id);save();renderCart()}
function renderCart(){
  $("cartCount").textContent=cart.reduce((s,x)=>s+x.qty,0);
  const lines=cart.map(x=>({...x,product:products.find(p=>p.id===x.id)})).filter(x=>x.product);
  $("cartItems").innerHTML=lines.length?lines.map(x=>`<div class="cart-line"><div><b>${escapeHtml(x.product.name)}</b><small>${money(x.product.price)} × ${x.qty}</small></div><div class="quantity"><button data-qty="${x.id}" data-delta="-1">−</button><b>${x.qty}</b><button data-qty="${x.id}" data-delta="1">+</button></div></div>`).join(""):`<div class="empty-state">Savatchangiz hozircha bo‘sh.</div>`;
  $("cartTotal").textContent=money(lines.reduce((s,x)=>s+x.product.price*x.qty,0));
  document.querySelectorAll("[data-qty]").forEach(b=>b.addEventListener("click",()=>changeQty(Number(b.dataset.qty),Number(b.dataset.delta))));
}
function openPanel(id){$("overlay").classList.remove("hidden");if(id==="cartDrawer")$(id).classList.add("open");else $(id).classList.remove("hidden")}
function closePanels(){$("overlay").classList.add("hidden");$("cartDrawer").classList.remove("open");$("accountModal").classList.add("hidden");$("adminModal").classList.add("hidden")}
$("cartBtn").addEventListener("click",()=>openPanel("cartDrawer"));
$("accountBtn").addEventListener("click",()=>openPanel("accountModal"));
$("overlay").addEventListener("click",closePanels);
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closePanels));
$("searchInput").addEventListener("input",renderProducts);
$("checkoutBtn").addEventListener("click",()=>showToast("Buyurtma berish va akkaunt tizimi keyingi bosqichda ulanadi."));
$("productForm").addEventListener("submit",e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);
  products.unshift({id:Date.now(),name:f.get("name").trim(),category:f.get("category").trim(),price:Number(f.get("price")),image:f.get("image").trim(),description:f.get("description").trim(),emoji:"📦"});
  save();renderCategories();renderProducts();renderAdmin();e.currentTarget.reset();showToast("Demo mahsulot qo‘shildi");
});
function renderAdmin(){$("adminList").innerHTML=products.map(p=>`<div class="admin-item"><span>${escapeHtml(p.name)} · ${money(p.price)}</span><button data-delete="${p.id}">O‘chirish</button></div>`).join("");document.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>{const id=Number(b.dataset.delete);products=products.filter(p=>p.id!==id);cart=cart.filter(x=>x.id!==id);save();renderAll();renderAdmin()}))}
function renderAll(){renderCategories();renderProducts();renderCart()}
$("year").textContent=new Date().getFullYear();
renderAll();
// Demo administrator panel: open with Ctrl+Shift+A. It is NOT protected authentication.
document.addEventListener("keydown",e=>{if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==="a"){openPanel("adminModal");renderAdmin()}});
