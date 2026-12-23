// 使用 Vue 3。物品從 Supabase 讀取（後台刪除後前端就看不到），另附 6 筆預設物品。
const SUPABASE_URL="https://ecpommgrypkhemlrdzcg.supabase.co";
const SUPABASE_KEY="sb_publishable_SXn-1QUdHtmZP4yStXO-pg_a3j46MNE";
const supabaseClient=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);

// 6 筆預設物品（寫在程式裡，無法從 Supabase 後台刪除）
const DEFAULT_ITEMS=[
 {id:"item-demo-01",name:"黑色皮夾",category:"其他",status:"拾獲",location:"學生餐廳",date:"2026-12-22",description:"黑色短夾，外側有壓紋。",contact:"學務處服務台（示範資料）",reporter:"王同學",image:""},
 {id:"item-demo-02",name:"學生證",category:"其他",status:"拾獲",location:"圖書館 1樓",date:"2026-12-21",description:"附藍色證件套。",contact:"學務處服務台（示範資料）",reporter:"陳同學",image:""},
 {id:"item-demo-03",name:"銀色保溫水壺",category:"其他",status:"遺失",location:"體育館",date:"2026-12-20",description:"瓶身貼有貓咪貼紙。",contact:"demo@example.com",reporter:"林同學",image:""},
 {id:"item-demo-04",name:"白色無線耳機",category:"電子產品",status:"遺失",location:"教學大樓 3樓",date:"2026-12-19",description:"含充電盒，盒子有些微刮痕。",contact:"demo@example.com",reporter:"張同學",image:""},
 {id:"item-demo-05",name:"工程計算機",category:"文具",status:"拾獲",location:"電腦教室",date:"2026-12-18",description:"黑色機身，背面貼有姓名貼。",contact:"學務處服務台（示範資料）",reporter:"李同學",image:""},
 {id:"item-demo-06",name:"深藍色連帽外套",category:"衣物",status:"拾獲",location:"操場看台",date:"2026-12-17",description:"L 號，胸前有白色字樣。",contact:"學務處服務台（示範資料）",reporter:"黃同學",image:""}
];

// 依刊登時間（created_at）由新到舊
async function getItems(){
 if(!supabaseClient)throw new Error("Supabase 未載入");
 const {data,error}=await supabaseClient
  .from("lost_items")
  .select("id,name,category,status,location,date,description,contact,reporter,image,created_at")
  .order("created_at",{ascending:false,nullsFirst:false});
 if(error)throw error;
 // 資料庫的物品排前面，預設物品接在後面（相同編號以資料庫為準）
 const rows=data||[];
 return rows.concat(DEFAULT_ITEMS.filter(d=>!rows.some(r=>r.id===d.id)));
}
// 頁面共用：載入資料；切回分頁時重新讀取
const loadItems={
 data(){return {items:[],loaded:false,loadError:""}},
 methods:{
  async load(){
   try{this.items=await getItems();this.loadError=""}
   catch(error){console.error(error);this.items=[];this.loadError="目前無法讀取資料，請稍後重新整理。"}
   this.loaded=true;
  }
 },
 mounted(){
  this.load();
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)this.load()});
  window.addEventListener("pageshow",e=>{if(e.persisted)this.load()});
 }
};

// 物品卡片元件：首頁和列表頁共用
const ItemCard={
 props:["item"],
 data(){return {imageFailed:false}},
 template:`
 <a class="item-card" :href="'item.html?app_key='+encodeURIComponent(item.id)">
  <div class="item-card-media">
   <img v-if="item.image && !imageFailed" :src="item.image" :alt="item.name+'的照片'" @error="imageFailed=true">
   <div v-else class="item-card-placeholder">暫無圖片</div>
   <span class="status-pill" :class="item.status==='遺失'?'status-lost':'status-found'">{{ item.status }}</span>
  </div>
  <div class="item-card-body">
   <p class="item-category">{{ item.category }}</p>
   <h3 class="item-name">{{ item.name }}</h3>
   <p class="item-desc">{{ item.description }}</p>
   <div class="item-meta"><span><i class="fa-solid fa-location-dot"></i> {{ item.location }}</span><span>{{ item.date }}</span></div>
  </div>
 </a>`
};

function setupNav(){
 const open=document.getElementById("navOpenButton"),close=document.getElementById("navCloseButton"),overlay=document.getElementById("navOverlay");
 if(open)open.addEventListener("click",()=>{overlay.classList.add("open");overlay.setAttribute("aria-hidden","false")});
 if(close)close.addEventListener("click",()=>{overlay.classList.remove("open");overlay.setAttribute("aria-hidden","true")});
}
setupNav();

// 首頁：最新三筆物品
const HomePage={mixins:[loadItems],computed:{latest(){return this.items.slice(0,3)}}};

// 列表頁：關鍵字、分類、狀態篩選
const ListPage={
 mixins:[loadItems],
 data(){
  const params=new URLSearchParams(location.search);
  const query=params.get("app_q")||"";
  return {keyword:query,query,category:params.get("app_cat")||"",status:""};
 },
 computed:{
  results(){
   const q=this.query.toLowerCase();
   return this.items.filter(item=>
    (!this.category||item.category===this.category)&&
    (!this.status||item.status===this.status)&&
    (!q||`${item.name} ${item.category} ${item.location} ${item.description}`.toLowerCase().includes(q)));
  }
 },
 methods:{reset(){this.keyword=this.query=this.category=this.status=""}}
};

// 詳情頁：找不到（例如後台已刪除）就顯示提示
const DetailPage={
 mixins:[loadItems],
 data(){return {imageFailed:false}},
 computed:{
  item(){
   const id=new URLSearchParams(location.search).get("app_key");
   return this.items.find(v=>v.id===id)||{};
  }
 }
};

// 刊登頁
const todayText=()=>new Date().toLocaleDateString("sv-SE"); // 本地日期 YYYY-MM-DD
const emptyForm=()=>({name:"",category:"",status:"拾獲",location:"",date:"",description:"",contact:"",reporter:""});
const PostPage={
 data(){return {form:emptyForm(),file:null,preview:"",message:"",ok:false,sending:false,today:todayText()}},
 methods:{
  show(message,ok=false){this.message=message;this.ok=ok},
  clearPhoto(){this.file=null;this.preview="";this.$refs.file.value=""},
  pickPhoto(event){
   const file=event.target.files[0];
   this.show("");
   if(!file)return;
   if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){
    this.clearPhoto();
    return this.show("請選擇 JPG、PNG、WEBP 或 GIF 圖片。");
   }
   if(file.size>2*1024*1024){
    this.clearPhoto();
    return this.show("圖片大小請勿超過 2MB。");
   }
   this.file=file;
   const reader=new FileReader();
   reader.onload=()=>{if(this.file===file)this.preview=reader.result};
   reader.readAsDataURL(file);
  },
  async submit(){
   if(this.sending)return;
   const f=this.form;
   if(!f.name.trim()||!f.location.trim()||!f.contact.trim())return this.show("必填欄位不能只輸入空白。");
   if(f.date>todayText())return this.show("日期不能選擇未來的時間。");
   if(!supabaseClient)return this.show("無法連線，請重新整理後再試。");
   this.sending=true;
   this.show("送出中…",true);
   try{
    const itemId="item-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    let imageUrl="";
    if(this.file){
     const path=`${itemId}.${this.file.type.split("/")[1]}`;
     const bucket=supabaseClient.storage.from("item-images");
     const {error}=await bucket.upload(path,this.file,{cacheControl:"3600",upsert:false});
     if(error)throw new Error("圖片上傳失敗："+error.message);
     imageUrl=bucket.getPublicUrl(path).data.publicUrl;
    }
    const item={id:itemId,name:f.name.trim(),category:f.category,status:f.status,location:f.location.trim(),date:f.date||todayText(),description:f.description.trim()||"刊登者尚未提供詳細描述。",contact:f.contact.trim(),reporter:f.reporter.trim()||"匿名使用者",image:imageUrl};
    const {error}=await supabaseClient.from("lost_items").insert([item]);
    if(error)throw new Error("雲端刊登失敗："+error.message);
    this.form=emptyForm();
    this.clearPhoto();
    this.show("刊登成功！",true);
   }catch(error){
    console.error(error);
    this.show(error.message);
   }finally{
    this.sending=false;
   }
  }
 }
};

// 依目前頁面啟動對應的 Vue 元件
const pages={"items.html":ListPage,"item.html":DetailPage,"post.html":PostPage};
const fileName=location.pathname.split("/").pop();
const options=pages[fileName]||pages[fileName+".html"]||HomePage;
Vue.createApp(options).component("item-card",ItemCard).mount("#app");
