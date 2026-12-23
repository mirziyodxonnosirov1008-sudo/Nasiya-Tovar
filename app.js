// Nasiya Tovar — Supabase Auth va ma'lumotlar bazasiga ulangan katalog.
const SUPABASE_URL = "https://atznwykufslnckyabnwa.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_yeTxL50ebJWwvdritmuJMQ_NkPUgjnN";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const money = n => new Intl.NumberFormat("uz-UZ").format(Number(n)||0) + " so‘m";
const $ = id => document.getElementById(id);
let products = [];
let cart = (() => { try { return JSON.parse(localStorage.getItem("nt_cart_v2")) || []; } catch { return []; } })();
let activeCategory = "Barchasi";
let currentUser = null;
let isAdmin = false;
const saveCart = () => localStorage.setItem("nt_cart_v2", JSON.stringify(cart));
function escapeHtml(s="") { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function toast(message) { const el=$("toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2800); }
function authMessage(message, error=false) { const el=$("authMessage"); el.textContent=message; el.classList.remove("hidden"); el.style.borderColor=error?"#e6b8b3":"#efdfb9"; }
function adminMessage(message,error=false){const el=$("adminMessage");el.textContent=message;el.classList.remove("hidden");el.style.borderColor=error?"#e6b8b3":"#efdfb9";}
function getCategories(){return ["Barchasi",...new Set(products.map(p=>p.category).filter(Boolean))];}
function renderCategories(){
  $("categoryRow").innerHTML=products.length?getCategories().map(c=>`<button class="category-chip ${c===activeCategory?"active":""}" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join(""):"";
  document.querySelectorAll("[data-category]").forEach(b=>b.addEventListener("click",()=>{activeCategory=b.dataset.category;renderCategories();renderProducts();}));
}
function renderProducts(){
  const q=$("searchInput").value.trim().toLowerCase();
  const filtered=products.filter(p=>(activeCategory==="Barchasi"||p.category===activeCategory)&&(`${p.name} ${p.category} ${p.description||""}`).toLowerCase().includes(q));
  $("productGrid").innerHTML=filtered.map(p=>`<article class="product-card"><div class="product-visual">${p.image_url?`<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" onerror="this.remove()">`:`<div class="product-placeholder">📦</div>`}<span class="product-tag">${p.is_available?"Mavjud":"Qolmagan"}</span></div><div class="product-info"><div class="product-category">${escapeHtml(p.category)}</div><h3>${escapeHtml(p.name)}</h3><div class="product-desc">${escapeHtml(p.description||"")}</div><div class="product-bottom"><span class="price">${money(p.price)}</span><button class="add-btn" data-add="${p.id}" aria-label="Savatchaga qo‘shish" ${p.is_available?"":"disabled"}>+</button></div></div></article>`).join("");
  $("emptyState").classList.toggle("hidden",filtered.length>0);
  if(!products.length){$("emptyState").querySelector("h3").textContent="Mahsulotlar tez orada joylanadi";$("emptyState").querySelector("p").textContent="Admin yangi mahsulotlar qo‘shganda shu yerda ko‘rinadi.";}
  else if(!filtered.length){$("emptyState").querySelector("h3").textContent="Mahsulot topilmadi";$("emptyState").querySelector("p").textContent="Boshqa nom bilan qidirib ko‘ring.";}
  document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>addToCart(b.dataset.add)));
}
async function loadProducts(){
  const {data,error}=await supabaseClient.from("products").select("*").order("created_at",{ascending:false});
  if(error){console.error(error);$("emptyState").classList.remove("hidden");$("emptyState").querySelector("h3").textContent="Katalogni yuklab bo‘lmadi";$("emptyState").querySelector("p").textContent="Ma’lumotlar bazasi sozlamalarini tekshirish kerak.";return;}
  products=data||[];renderAll();
  if(isAdmin)renderAdminProducts();
}
function addToCart(id){const p=products.find(x=>x.id===id);if(!p||!p.is_available)return;const line=cart.find(x=>x.id===id);if(line)line.qty++;else cart.push({id,qty:1});saveCart();renderCart();toast("Mahsulot savatchaga qo‘shildi");}
function changeQty(id,delta){const line=cart.find(x=>x.id===id);if(!line)return;line.qty+=delta;if(line.qty<=0)cart=cart.filter(x=>x.id!==id);saveCart();renderCart();}
function renderCart(){
  $("cartCount").textContent=cart.reduce((s,x)=>s+x.qty,0);
  const lines=cart.map(x=>({...x,product:products.find(p=>p.id===x.id)})).filter(x=>x.product);
  $("cartItems").innerHTML=lines.length?lines.map(x=>`<div class="cart-line"><div><b>${escapeHtml(x.product.name)}</b><small>${money(x.product.price)} × ${x.qty}</small></div><div class="quantity"><button data-qty="${x.id}" data-delta="-1">−</button><b>${x.qty}</b><button data-qty="${x.id}" data-delta="1">+</button></div></div>`).join(""):`<div class="empty-state"><h3>Savatchangiz bo‘sh</h3><p>Katalogdan mahsulot tanlang.</p></div>`;
  $("cartTotal").textContent=money(lines.reduce((s,x)=>s+x.product.price*x.qty,0));
  document.querySelectorAll("[data-qty]").forEach(b=>b.addEventListener("click",()=>changeQty(b.dataset.qty,Number(b.dataset.delta))));
}
function openPanel(id){$("overlay").classList.remove("hidden");if(id==="cartDrawer")$(id).classList.add("open");else $(id).classList.remove("hidden");}
function closePanels(){$("overlay").classList.add("hidden");$("cartDrawer").classList.remove("open");$("accountModal").classList.add("hidden");}
function renderAll(){renderCategories();renderProducts();renderCart();}
function resetProductForm(){const f=$("productForm");if(f)f.reset();if(f)f.elements.id.value="";if(f)f.elements.is_available.checked=true;$("productImagePreview").removeAttribute("src");$("productImagePreview").classList.add("hidden");$("saveProductBtn").textContent="Mahsulotni saqlash";}
function safeFileName(name){return String(name||"rasm").toLowerCase().replace(/[^a-z0-9._-]+/g,"-").replace(/^-+|-+$/g,"").slice(-80)||"rasm";}
$("productImageFile").addEventListener("change",e=>{
  const file=e.target.files?.[0];const preview=$("productImagePreview");
  if(!file){preview.classList.add("hidden");return;}
  if(!file.type.startsWith("image/")){adminMessage("Faqat rasm faylini tanlang.",true);e.target.value="";return;}
  if(file.size>5*1024*1024){adminMessage("Rasm hajmi 5 MB dan oshmasligi kerak.",true);e.target.value="";return;}
  preview.src=URL.createObjectURL(file);preview.classList.remove("hidden");
});
async function uploadProductImage(file){
  if(!file)return null;
  if(!file.type.startsWith("image/"))throw new Error("Faqat rasm faylini tanlang.");
  if(file.size>5*1024*1024)throw new Error("Rasm hajmi 5 MB dan oshmasligi kerak.");
  const path=`${currentUser.id}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
  const {error}=await supabaseClient.storage.from("product-images").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});
  if(error)throw error;
  const {data}=supabaseClient.storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
}
function renderAdminProducts(){
  $("adminProductList").innerHTML=products.length?products.map(p=>`<div class="admin-product"><div><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.category)} · ${money(p.price)} · ${p.is_available?"Mavjud":"Qolmagan"}</small></div><div class="admin-product-buttons"><button type="button" data-edit="${p.id}">Tahrir</button><button type="button" data-delete="${p.id}">O‘chirish</button></div></div>`).join(""):"<p>Hozircha mahsulot yo‘q.</p>";
  document.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>{const p=products.find(x=>x.id===b.dataset.edit);if(!p)return;const f=$("productForm");f.elements.id.value=p.id;f.elements.name.value=p.name;f.elements.category.value=p.category;f.elements.description.value=p.description||"";f.elements.price.value=p.price;f.elements.image_url.value=p.image_url||"";f.elements.is_available.checked=!!p.is_available;$("saveProductBtn").textContent="O‘zgarishni saqlash";f.scrollIntoView({behavior:"smooth",block:"start"});}));
  document.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("Bu mahsulotni o‘chirmoqchimisiz?"))return;const {error}=await supabaseClient.from("products").delete().eq("id",b.dataset.delete);if(error){adminMessage("O‘chirish amalga oshmadi: "+error.message,true);return;}toast("Mahsulot o‘chirildi");await loadProducts();renderAdminProducts();}));
}
async function checkAdmin(user){
  if(!user){isAdmin=false;$("adminPanel").classList.add("hidden");return;}
  const {data,error}=await supabaseClient.from("user_roles").select("role").eq("user_id",user.id).maybeSingle();
  isAdmin=!error&&data?.role==="admin";
  $("adminPanel").classList.toggle("hidden",!isAdmin);
  if(isAdmin)renderAdminProducts();
}
function setAuthView(user){
  currentUser=user||null;
  $("authForms").classList.toggle("hidden",!!user);
  $("signedInPanel").classList.toggle("hidden",!user);
  if(user){$("signedInEmail").textContent=`Tizimga kirdingiz: ${user.email||"email ko‘rsatilmagan"}`;checkAdmin(user);}
  else {$("adminPanel").classList.add("hidden");isAdmin=false;}
}
async function refreshAuth(){const {data:{session}}=await supabaseClient.auth.getSession();setAuthView(session?.user||null);}
$("cartBtn").addEventListener("click",()=>openPanel("cartDrawer"));
$("accountBtn").addEventListener("click",()=>{authMessage("");openPanel("accountModal");refreshAuth();});
$("overlay").addEventListener("click",closePanels);
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closePanels));
$("searchInput").addEventListener("input",renderProducts);
$("menuToggle").addEventListener("click",()=>$("mainNav").classList.toggle("show"));
$("checkoutBtn").addEventListener("click",()=>toast("Buyurtma berish tizimi keyingi bosqichda ulanadi."));
$("signupForm").addEventListener("submit",async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);const email=String(f.get("email")).trim();const password=String(f.get("password"));
  const {data,error}=await supabaseClient.auth.signUp({email,password,options:{emailRedirectTo:"https://mirziyodxonnosirov1008-sudo.github.io/Nasiya-Tovar/",data:{full_name:String(f.get("full_name")).trim(),phone:String(f.get("phone")).trim()}}});
  if(error){authMessage(error.message,true);return;}
  if(data.session){authMessage("Akkaunt yaratildi va tizimga kirdingiz.");setAuthView(data.user);}else authMessage("Ro‘yxatdan o‘tish muvaffaqiyatli! Gmail pochtangizni ochib, tasdiqlash havolasini bosing.");
  e.currentTarget.reset();
});
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);const {data,error}=await supabaseClient.auth.signInWithPassword({email:String(f.get("email")).trim(),password:String(f.get("password"))});
  if(error){authMessage(error.message,true);return;}authMessage("Tizimga muvaffaqiyatli kirdingiz.");setAuthView(data.user);e.currentTarget.reset();
});
$("signOutBtn").addEventListener("click",async()=>{const {error}=await supabaseClient.auth.signOut();if(error){authMessage(error.message,true);return;}setAuthView(null);authMessage("Akkauntdan chiqdingiz.");});
$("productForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!isAdmin){adminMessage("Admin ruxsati topilmadi.",true);return;}
  const f=e.currentTarget;const id=f.elements.id.value;const saveButton=$("saveProductBtn");
  saveButton.disabled=true;saveButton.textContent="Saqlanmoqda...";
  try{
    let imageUrl=f.elements.image_url.value.trim()||null;
    const selectedFile=f.elements.image_file.files?.[0];
    if(selectedFile){imageUrl=await uploadProductImage(selectedFile);}
    const payload={name:f.elements.name.value.trim(),category:f.elements.category.value.trim(),description:f.elements.description.value.trim(),price:Number(f.elements.price.value),image_url:imageUrl,is_available:f.elements.is_available.checked};
    const result=id?await supabaseClient.from("products").update(payload).eq("id",id):await supabaseClient.from("products").insert(payload);
    if(result.error)throw result.error;
    adminMessage(id?"Mahsulot yangilandi.":"Yangi mahsulot qo‘shildi.");resetProductForm();await loadProducts();renderAdminProducts();
  }catch(error){console.error(error);adminMessage("Saqlash amalga oshmadi: "+(error.message||"Noma’lum xato")+". Supabase Storage sozlamalarini tekshiring.",true);}
  finally{saveButton.disabled=false;if(!f.elements.id.value)saveButton.textContent="Mahsulotni saqlash";}
});
$("cancelEditBtn").addEventListener("click",resetProductForm);
$("year").textContent=new Date().getFullYear();
renderAll();loadProducts();refreshAuth();
supabaseClient.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>setAuthView(session?.user||null),0);});
