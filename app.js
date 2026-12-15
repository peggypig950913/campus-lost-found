// 共用物品資料：預先建立 6 筆；localStorage 讓新增的物品保留在瀏覽器中。
const defaultItems = [
 {id:"item-8f3a9b2e1d",name:"白色無線藍牙耳機",category:"電子產品",status:"遺失",location:"圖書館 3 樓閱覽區",date:"2026-03-04",description:"白色充電盒外殼，盒蓋上貼著一張藍色圓形貼紙，裡面是左耳耳機。最後一次使用是在圖書館 3 樓閱覽區。",contact:"圖書館櫃檯分機 2201",reporter:"王同學",image:"https://files.cdn-files-a.com/admin/system_photos_stock/800_6af65dd6d2ebc.jpg?ratio=16:9&format=avif"},
 {id:"item-9d4e2f7a1c",name:"深藍色棒球外套",category:"衣物",status:"拾獲",location:"活動中心 2 樓看台",date:"2026-03-02",description:"深藍色棒球外套，左胸繡有名字縮寫 Y.H.，尺寸為 M，袖口有些許磨損。活動結束後於活動中心看台撿獲。",contact:"學務處 04-1234-5678",reporter:"李同學",image:"https://files.cdn-files-a.com/uploads/12784626/800_un-6b1e860f28d51.jpg?ratio=3:2&format=avif"},
 {id:"item-3c7d1a4b8e",name:"黑色行動電源",category:"電子產品",status:"拾獲",location:"體育館一樓櫃檯",date:"2026-03-05",description:"10000mAh 黑色行動電源，背面有姓名貼紙但字跡已模糊，附一條短短的充電線。",contact:"體育館櫃檯分機 1508",reporter:"陳同學",image:"https://files.cdn-files-a.com/admin/system_photos_stock/800_6af7511824bf7.jpg?ratio=16:9&format=avif"},
 {id:"item-6b2f9c0d3a",name:"學生證（王同學）",category:"其他",status:"拾獲",location:"教學大樓 A 棟 2 樓走廊",date:"2026-03-03",description:"學生證一張，姓名為王同學，卡套是透明款式。已送交學務處服務台保管。",contact:"學務處服務台",reporter:"活動組",image:"https://files.cdn-files-a.com/admin/system_photos_stock/800_696770a58d3d7.jpg?ratio=16:9&format=avif"},
 {id:"item-1a8c5b6e2f",name:"無印風格線圈筆記本",category:"文具",status:"遺失",location:"教學大樓 A201 教室",date:"2026-03-06",description:"米白色線圈筆記本，封面沒有任何圖案，內頁有經濟學課堂筆記與幾張手寫公式。",contact:"a201@example.edu.tw",reporter:"林同學",image:"https://files.cdn-files-a.com/admin/system_photos_stock/800_696123c206e7c.jpg?ratio=16:9&format=avif"},
 {id:"item-5f9b3d8c7a",name:"不鏽鋼保溫瓶",category:"其他",status:"遺失",location:"學生餐廳二樓座位區",date:"2026-03-05",description:"銀色不鏽鋼保溫瓶，容量約 500ml，瓶身有一圈黑色矽膠杯套，杯套上貼著一張貓咪貼紙。",contact:"student@example.edu.tw",reporter:"張同學",image:"https://files.cdn-files-a.com/admin/system_photos_stock/800_6af3c23a24d0f.jpg?ratio=16:9&format=avif"}
];

const SUPABASE_URL="https://ecpommgrypkhemlrdzcg.supabase.co";
const SUPABASE_KEY="sb_publishable_SXn-1QUdHtmZP4yStXO-pg_a3j46MNE";
const supabaseClient=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);

async function getItems(){
 const extra=JSON.parse(localStorage.getItem("campusLostItems")||"[]");
 if(!supabaseClient)return [...extra,...defaultItems];
 try{
  const {data,error}=await supabaseClient
   .from("lost_items")
   .select("*")
   .order("created_at",{ascending:false});
  if(error)throw error;
  const cloudItems=(data||[]).map(item=>({...item,image:item.image||""}));
  return [...cloudItems,...extra,...defaultItems];
 }catch(error){
  console.error("無法從 Supabase 讀取物品：",error);
  return [...extra,...defaultItems];
 }
}
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function itemCard(item){
 return `<a class="item-card" href="item.html?app_key=${encodeURIComponent(item.id)}">
 <div class="item-card-media"><img src="${esc(item.image)}" alt="${esc(item.name)}的照片"><span class="status-pill ${item.status==="遺失"?"status-lost":"status-found"}">${esc(item.status)}</span></div>
 <div class="item-card-body"><p class="item-category">${esc(item.category)}</p><h3 class="item-name">${esc(item.name)}</h3><p class="item-desc">${esc(item.description)}</p><div class="item-meta"><span><i class="fa-solid fa-location-dot"></i> ${esc(item.location)}</span><span>${esc(item.date)}</span></div></div></a>`;
}
function setupNav(){
 const open=document.getElementById("navOpenButton"),close=document.getElementById("navCloseButton"),overlay=document.getElementById("navOverlay");
 if(open)open.addEventListener("click",()=>{overlay.classList.add("open");overlay.setAttribute("aria-hidden","false")});
 if(close)close.addEventListener("click",()=>{overlay.classList.remove("open");overlay.setAttribute("aria-hidden","true")});
}
setupNav();

// 首頁：渲染最新三筆物品。
const latestGrid=document.getElementById("latestGrid");
if(latestGrid){
 getItems().then(items=>{
  latestGrid.innerHTML=items.slice(0,3).map(itemCard).join("");
 });
}

// 列表頁：讀取 URL參數、分類與關鍵字後進行即時篩選。
const itemsGrid=document.getElementById("itemsGrid");
if(itemsGrid){
 const params=new URLSearchParams(location.search),searchInput=document.getElementById("searchInput");
 let category=params.get("app_cat")||"",query=params.get("app_q")||"",status="";
 searchInput.value=query;
 const chips=document.querySelectorAll(".chip");
 chips.forEach(chip=>{
  if(chip.dataset.category!==undefined&&chip.dataset.category===category)chip.classList.add("active");
  else if(chip.dataset.category!==undefined)chip.classList.remove("active");
 });
 async function render(){
  const items=await getItems();
  const result=items.filter(item=>(!category||item.category===category)&&(!status||item.status===status)&&(!query||`${item.name} ${item.category} ${item.location} ${item.description}`.toLowerCase().includes(query.toLowerCase())));
  itemsGrid.innerHTML=result.map(itemCard).join("");
  document.getElementById("resultCount").textContent=`共找到 ${result.length} 件物品`;
  document.getElementById("itemsEmpty").style.display=result.length?"none":"block";
 }
 document.getElementById("searchForm").addEventListener("submit",e=>{e.preventDefault();query=searchInput.value.trim();render()});
 document.querySelectorAll("[data-category]").forEach(chip=>chip.addEventListener("click",()=>{category=chip.dataset.category;document.querySelectorAll("[data-category]").forEach(c=>c.classList.toggle("active",c===chip));render()}));
 document.querySelectorAll("[data-status]").forEach(chip=>chip.addEventListener("click",()=>{status=chip.dataset.status;document.querySelectorAll("[data-status]").forEach(c=>c.classList.toggle("active",c===chip));render()}));
 document.getElementById("resetFilters").addEventListener("click",()=>{category="";status="";query="";searchInput.value="";document.querySelectorAll(".chip").forEach(c=>c.classList.remove("active"));document.querySelectorAll('[data-category=""],[data-status=""]').forEach(c=>c.classList.add("active"));render()});
 document.getElementById("resetFilters").style.display="inline";
 render();
}

// 刊登頁：表單驗證、建立新物品並存入 localStorage。
const postForm=document.getElementById("postForm");
if(postForm){
 let uploadedImage="";
 let uploadedFile=null;
 const cameraInput=document.getElementById("itemImageCamera");
 const galleryInput=document.getElementById("itemImageGallery");
 const cloudInput=document.getElementById("itemImageCloud");
 const fileInput=document.getElementById("itemImageFile");
 const openCameraButton=document.getElementById("openCameraButton");
 const openGalleryButton=document.getElementById("openGalleryButton");
 const openCloudButton=document.getElementById("openCloudButton");
 const openFileButton=document.getElementById("openFileButton");
 const photoPreview=document.getElementById("photoPreview");
 if(openCameraButton)openCameraButton.addEventListener("click",()=>cameraInput?.click());
 if(openGalleryButton)openGalleryButton.addEventListener("click",()=>galleryInput?.click());
 if(openCloudButton)openCloudButton.addEventListener("click",()=>cloudInput?.click());
 if(openFileButton)openFileButton.addEventListener("click",()=>fileInput?.click());
 function previewImage(file){
  if(!file)return;
  if(file.size>2*1024*1024){
   document.getElementById("formStatus").textContent="圖片大小請勿超過 2MB。";
   document.getElementById("formStatus").style.color="#b91c1c";
   if(cameraInput)cameraInput.value="";
   if(galleryInput)galleryInput.value="";
   return;
  }
  uploadedFile=file;
  const reader=new FileReader();
  reader.onload=()=>{
   uploadedImage=reader.result;
   photoPreview.src=uploadedImage;
   photoPreview.classList.add("visible");
  };
  reader.readAsDataURL(file);
 }
 if(cameraInput)cameraInput.addEventListener("change",()=>previewImage(cameraInput.files[0]));
 if(galleryInput)galleryInput.addEventListener("change",()=>previewImage(galleryInput.files[0]));
 if(cloudInput)cloudInput.addEventListener("change",()=>previewImage(cloudInput.files[0]));
 if(fileInput)fileInput.addEventListener("change",()=>previewImage(fileInput.files[0]));
 postForm.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!postForm.reportValidity())return;
  const data=new FormData(postForm);
  const itemId="item-"+Date.now().toString(36);
  let storedImageUrl="";
  if(supabaseClient&&uploadedFile){
   const extension=(uploadedFile.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");
   const storagePath=`${itemId}.${extension}`;
   const {error:uploadError}=await supabaseClient
    .storage
    .from("item-images")
    .upload(storagePath,uploadedFile,{cacheControl:"3600",upsert:false});
   if(uploadError){
    console.error("Supabase Storage 上傳失敗：",uploadError);
    document.getElementById("formStatus").textContent="圖片上傳失敗："+uploadError.message;
    document.getElementById("formStatus").style.color="#b91c1c";
    return;
   }
   storedImageUrl=supabaseClient.storage.from("item-images").getPublicUrl(storagePath).data.publicUrl;
  }
  const item={id:itemId,name:data.get("itemName").trim(),category:data.get("itemCategory"),status:data.get("itemStatus"),location:data.get("itemLocation").trim(),date:data.get("itemDate")||new Date().toISOString().slice(0,10),description:data.get("itemDescription").trim()||"刊登者尚未提供詳細描述。",contact:data.get("itemContact").trim()||"請透過刊登頁聯絡刊登者",reporter:data.get("itemReporter").trim()||"匿名使用者",image:storedImageUrl||uploadedImage};
  let savedToCloud=false;
  if(supabaseClient){
   const {error}=await supabaseClient.from("lost_items").insert([item]);
   if(error){
    console.error("Supabase 刊登失敗：",error);
    document.getElementById("formStatus").textContent="雲端刊登失敗："+error.message;
    document.getElementById("formStatus").style.color="#b91c1c";
    return;
   }
   savedToCloud=true;
  }
  const extra=JSON.parse(localStorage.getItem("campusLostItems")||"[]");
  localStorage.setItem("campusLostItems",JSON.stringify([item,...extra]));
  document.getElementById("formStatus").textContent=savedToCloud?"刊登成功！物品已同步到雲端列表。":"刊登成功！物品已加入本機列表。";
  document.getElementById("formStatus").style.color="#0f7a49";
  postForm.reset();
  uploadedFile=null;
  uploadedImage="";
  if(photoPreview){
   photoPreview.removeAttribute("src");
   photoPreview.classList.remove("visible");
  }
 });
}

// 詳情頁：依 app_key 從資料中找出指定物品。
const detail=document.getElementById("itemDetail");
if(detail){
 const id=new URLSearchParams(location.search).get("app_key");
 getItems().then(items=>{
  const item=items.find(v=>v.id===id)||items[0];
  document.getElementById("detailName").textContent=item.name;
  document.getElementById("detailCategory").textContent=item.category;
  document.getElementById("detailStatus").textContent=item.status;
  document.getElementById("detailStatus").className=`status-pill ${item.status==="遺失"?"status-lost":"status-found"}`;
  document.getElementById("detailLocation").textContent=item.location;
  document.getElementById("detailDate").textContent=item.date;
  document.getElementById("detailContact").textContent=item.contact;
  document.getElementById("detailReporter").textContent=item.reporter;
  document.getElementByById("detailDescription").textContent=item.description;
  const image=document.getElementById("detailImage");
  image.src=item.image||"https://via.placeholder.com/800x600/eef3fb/55657e?text=校園失物";
  image.alt=item.name+"的照片";
 });
}
