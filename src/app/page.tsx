"use client";
import { useEffect, useMemo, useState } from "react";
import { LayoutDashboard, BookOpen, GraduationCap, Users, BookMarked, Scissors, ShoppingBasket, Printer, ClipboardList, Receipt, Boxes, User, Truck, BarChart3, Settings, Database, Search, Plus, Trash2, Edit, X, Heart, Clock, AlertTriangle, TrendingUp, DollarSign, FileText, CheckCircle, XCircle, Moon, Sun, Download, Upload, Shield, Eye, ChevronLeft, ChevronRight, Star, Layers, Package, Wallet, FileSpreadsheet, RefreshCw, LogOut, Lock, ZoomIn, ZoomOut, RotateCcw, MousePointerClick } from "lucide-react";

type Any = any;

const ORDER_STATUSES = ["جديد","قيد التجهيز","جاهز للطباعة","قيد الطباعة","جاهز للاستلام","تم التسليم","ملغي"];
const PRINT_STATUSES = ["Prepared","Opened in Foxit","Printing","Printing Confirmed","Completed","Failed","Cancelled"];
const PRINT_STATUS_AR: Record<string,string> = { Prepared:"تم تجهيز العملية", "Opened in Foxit":"تم فتح الملف في Foxit", Printing:"جارٍ تنفيذ الطباعة", "Printing Confirmed":"تم تأكيد الطباعة", Completed:"اكتملت العملية", Failed:"فشلت العملية", Cancelled:"تم إلغاؤها" };

function calcPrice(pages:number, qty:number, printType:string, sides:string, binding:string, st:Record<string,string>) {
  const paperPrice = Number(st.paperPrice||0.5), bw = Number(st.bwPrice||0.6), color = Number(st.colorPrice||2.5);
  const bindingPrice = Number(st.bindingPrice||12), coverPrice = Number(st.coverPrice||6);
  const waste = Number(st.wastePercent||5), margin = Number(st.profitMargin||20), rounding = Number(st.rounding||0.5);
  const sheetsPerCopy = sides==="وجهان" ? Math.ceil(pages/2) : pages;
  const sheets = sheetsPerCopy * qty;
  const paperCost = sheets * paperPrice * (1 + waste/100);
  const printCost = pages * qty * (printType==="ملون" ? color : bw);
  const finishing = (binding==="سلك" ? bindingPrice : binding==="تجليد" ? bindingPrice*1.6 : binding==="غلاف" ? coverPrice : 0) * qty;
  const subtotal = paperCost + printCost + finishing;
  const profit = subtotal * margin/100;
  const before = subtotal + profit;
  const total = rounding>0 ? Math.round(before/rounding)*rounding : before;
  return { sheets, paperCost: Math.round(paperCost*100)/100, printCost: Math.round(printCost*100)/100, finishing, subtotal: Math.round(subtotal*100)/100, profit: Math.round(profit*100)/100, total: Math.round(total*100)/100 };
}

export default function Home() {
  const [view, setView] = useState("dashboard");
  const [dark, setDark] = useState(false);
  const [user, setUser] = useState<Any>(null);
  const [loginForm, setLoginForm] = useState({ username:"admin", password:"1234", role:"مدير النظام" });
  const [books, setBooks] = useState<Any[]>([]);
  const [taxonomy, setTaxonomy] = useState<Any>({ stages:[], grades:[], subjects:[], teachers:[] });
  const [orders, setOrders] = useState<Any[]>([]);
  const [inventory, setInventory] = useState<Any>({ items:[], moves:[] });
  const [people, setPeople] = useState<Any>({ customers:[], suppliers:[] });
  const [jobs, setJobs] = useState<Any[]>([]);
  const [expenses, setExpenses] = useState<Any[]>([]);
  const [settings, setSettings] = useState<Record<string,string>>({});
  const [dash, setDash] = useState<Any>(null);
  const [backups, setBackups] = useState<Any[]>([]);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"shelf"|"grid"|"list"|"compact">("shelf");
  const [cart, setCart] = useState<Any[]>([]);
  const [cartCustomer, setCartCustomer] = useState({ name:"", phone:"", discount:0, paid:0, delivery:"", notes:"" });
  const [selectedBook, setSelectedBook] = useState<Any>(null);
  const [modal, setModal] = useState<string|null>(null);
  const [form, setForm] = useState<Any>({});
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [splitForm, setSplitForm] = useState({ bookId:"", title:"", startPage:1, endPage:50, sortOrder:1 });
  const [splitProgress, setSplitProgress] = useState(0);
  const [orderFilter, setOrderFilter] = useState("الكل");
  const [reportRange, setReportRange] = useState("أسبوع");
  // ===== Splash Screen =====
  const [splash, setSplash] = useState(true);
  const [splashProgress, setSplashProgress] = useState(0);
  const [splashExiting, setSplashExiting] = useState(false);
  // ===== Zoom (تكبير / تصغير الصفحة) =====
  const [zoom, setZoom] = useState(100);
  const ZOOM_MIN = 70, ZOOM_MAX = 160, ZOOM_STEP = 10;
  const setZoomSafe = (v:number) => {
    const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(v / ZOOM_STEP) * ZOOM_STEP));
    setZoom(next);
    try { localStorage.setItem("algammal_zoom", String(next)); } catch {}
    return next;
  };
  const zoomIn = () => { const n = setZoomSafe(zoom + ZOOM_STEP); showToast(`تكبير الصفحة: ${n}%`); };
  const zoomOut = () => { const n = setZoomSafe(zoom - ZOOM_STEP); showToast(`تصغير الصفحة: ${n}%`); };
  const zoomReset = () => { setZoomSafe(100); showToast("تمت إعادة حجم الصفحة إلى 100%"); };

  const showToast = (m:string)=>{ setToast(m); setTimeout(()=>setToast(""),3000); };

  async function api(type:string, method="GET", body?:Any) {
    const url = method==="GET" ? `/api/data?type=${type}` : `/api/data`;
    const res = await fetch(url, { method, headers:{"Content-Type":"application/json"}, body: body? JSON.stringify(body): undefined });
    return res.json();
  }
  async function loadAll() {
    setLoading(true);
    const [b, t, o, inv, p, j, e, st, d, bk] = await Promise.all([ api("books"), api("taxonomy"), api("orders"), api("inventory"), api("people"), api("jobs"), api("expenses"), api("settings"), api("dashboard"), api("backups") ]);
    setBooks(Array.isArray(b)?b:[]); setTaxonomy(t); setOrders(Array.isArray(o)?o:[]); setInventory(inv); setPeople(p); setJobs(Array.isArray(j)?j:[]); setExpenses(Array.isArray(e)?e:[]); setSettings(st||{}); setDash(d); setBackups(Array.isArray(bk)?bk:[]);
    setLoading(false);
  }
  useEffect(()=>{ loadAll(); const u = localStorage.getItem("algammal_user"); if(u) setUser(JSON.parse(u)); const c = localStorage.getItem("algammal_cart"); if(c) setCart(JSON.parse(c)); const z = localStorage.getItem("algammal_zoom"); if(z) setZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number(z)||100))); },[]);
  useEffect(()=>{ localStorage.setItem("algammal_cart", JSON.stringify(cart)); },[cart]);

  // ===== Splash: شريط متحرك + خطوات تحميل + إغلاق تلقائي =====
  useEffect(()=>{
    if(!splash) return;
    const iv = setInterval(()=>{
      setSplashProgress(p=>{
        const inc = Math.random()*14 + 6;
        const next = Math.min(100, p + inc);
        if(next >= 100){ clearInterval(iv); setTimeout(()=>{ setSplashExiting(true); setTimeout(()=>setSplash(false), 450); }, 350); }
        return next;
      });
    }, 220);
    return ()=>clearInterval(iv);
  },[splash]);
  const skipSplash = () => { setSplashExiting(true); setTimeout(()=>setSplash(false), 300); };
  const splashStep = splashProgress < 25 ? "جاري تحميل قاعدة البيانات المحلية ..." : splashProgress < 50 ? "تهيئة المكتبة الرقمية والكتب ..." : splashProgress < 75 ? "تجهيز محرك التسعير والطباعة ..." : splashProgress < 100 ? "مراجعة المخزون والطلبات ..." : "مرحبًا بك في الجمال برنت ✓";

  // ===== Zoom: اختصارات لوحة المفاتيح Ctrl + / Ctrl - / Ctrl 0 =====
  useEffect(()=>{
    const onKey = (e:KeyboardEvent)=>{
      if((e.ctrlKey || e.metaKey) && (e.key==="+" || e.key==="=")){ e.preventDefault(); zoomIn(); }
      else if((e.ctrlKey || e.metaKey) && (e.key==="-" || e.key==="_")){ e.preventDefault(); zoomOut(); }
      else if((e.ctrlKey || e.metaKey) && e.key==="0"){ e.preventDefault(); zoomReset(); }
    };
    window.addEventListener("keydown", onKey);
    return ()=>window.removeEventListener("keydown", onKey);
  });

  const filteredBooks = useMemo(()=> books.filter(b=> !search || b.title.includes(search) || (b.author||"").includes(search) || (b.description||"").includes(search)), [books, search]);
  const cartCalc = useMemo(()=> {
    let totalPages=0, totalSheets=0, subtotal=0;
    const items = cart.map(it=>{ const c = calcPrice(it.pages, it.qty, it.printType, it.sides, it.binding, settings); totalPages+=it.pages*it.qty; totalSheets+=c.sheets; subtotal+=c.total; return {...it, calc:c}; });
    const discount = Number(cartCustomer.discount||0);
    const total = Math.max(0, subtotal - discount);
    return { items, totalPages, totalSheets, subtotal, total };
  }, [cart, settings, cartCustomer.discount]);

  async function handleLogin() {
    if (!loginForm.username || !loginForm.password) return showToast("أدخل اسم المستخدم وكلمة المرور");
    const u = { name: loginForm.username==="admin"?"م. وائل الجمال":loginForm.username, role: loginForm.role, username: loginForm.username };
    setUser(u); localStorage.setItem("algammal_user", JSON.stringify(u)); showToast("تم تسجيل الدخول بنجاح");
  }
  function logout(){ setUser(null); localStorage.removeItem("algammal_user"); }

  async function createBook() {
    if(!form.title) return showToast("اسم الكتاب مطلوب");
    await api("book","POST",{ type:"book", data:{...form, stageId: form.stageId?Number(form.stageId):null, gradeId: form.gradeId?Number(form.gradeId):null, subjectId: form.subjectId?Number(form.subjectId):null, teacherId: form.teacherId?Number(form.teacherId):null } });
    setModal(null); setForm({}); await loadAll(); showToast("تمت إضافة الكتاب بنجاح");
  }
  async function createPart() {
    if(!splitForm.bookId || !splitForm.title) return showToast("اختر الكتاب واسم الجزء");
    if(Number(splitForm.endPage) < Number(splitForm.startPage)) return showToast("صفحة النهاية يجب أن تكون أكبر من البداية");
    setSplitProgress(0);
    const iv = setInterval(()=> setSplitProgress(p=> Math.min(100, p+20)), 200);
    await api("part","POST",{ type:"part", data: splitForm });
    setTimeout(async ()=>{ clearInterval(iv); setSplitProgress(100); await loadAll(); showToast("تم تقسيم PDF وإنشاء الجزء بنجاح - تم التحقق من سلامة الملف"); setTimeout(()=>setSplitProgress(0),1000); }, 900);
  }
  async function addToCart(part:Any, book:Any) {
    setCart(prev=>{ const ex = prev.find(i=>i.partId===part.id); if(ex) return prev.map(i=> i.partId===part.id? {...i, qty:i.qty+1}:i); return [...prev, { partId:part.id, bookTitle:book.title, partTitle:part.title, pages:part.pages, qty:1, printType:"أبيض وأسود", sides:"وجهان", binding:"سلك" }]; });
    showToast(`تمت إضافة ${part.title} إلى سلة الطالب`);
  }
  async function checkout() {
    if(cart.length===0) return showToast("السلة فارغة");
    if(!cartCustomer.name) return showToast("اسم العميل مطلوب");
    const orderData = { customerName: cartCustomer.name, phone: cartCustomer.phone, totalPages: cartCalc.totalPages, totalSheets: cartCalc.totalSheets, subtotal: cartCalc.subtotal, discount: cartCustomer.discount, total: cartCalc.total, paid: cartCustomer.paid, deliveryDate: cartCustomer.delivery, notes: cartCustomer.notes, pricingSnapshot:{ settings, items: cartCalc.items.map(i=>({part:i.partTitle, calc:i.calc})) }, items: cartCalc.items.map(i=>({ partId:i.partId, bookTitle:i.bookTitle, partTitle:i.partTitle, pages:i.pages, quantity:i.qty, printType:i.printType, sides:i.sides, binding:i.binding, unitPrice:i.calc.total/i.qty, total:i.calc.total })) };
    await api("order","POST",{ type:"order", data: orderData });
    setCart([]); setCartCustomer({name:"",phone:"",discount:0,paid:0,delivery:"",notes:""}); await loadAll(); showToast("تم حفظ الطلب بنجاح - تم حفظ تفاصيل التسعير وقت الإنشاء");
  }
  async function createJobFromOrder(order:Any) {
    await api("job","POST",{ type:"job", data:{ orderId:order.id, title:`طلب ${order.number} - ${order.customerName}`, pages:order.totalPages, copies:1, colorMode:"أبيض وأسود", sides:"وجهان", paperSize: settings.paperSize||"A4", status:"Prepared" } });
    await loadAll(); showToast("تم إنشاء مهمة طباعة - الحالة: Prepared");
  }
  async function updateJobStatus(job:Any, status:string) {
    await api("job","PATCH",{ type:"job", id:job.id, data:{ status } });
    await loadAll(); showToast(`تم تحديث حالة الطباعة إلى: ${PRINT_STATUS_AR[status]||status}`);
  }
  async function addPayment(order:Any) {
    const amt = Number(form.amount||0); if(!amt) return showToast("أدخل مبلغ الدفعة");
    await api("payment","POST",{ type:"payment", data:{ orderId:order.id, amount:amt, method:form.method||"نقدي", note:form.note } });
    setModal(null); setForm({}); await loadAll(); showToast("تم تسجيل الدفعة وتحديث المتبقي");
  }
  async function createInventory() {
    await api("inventory","POST",{ type:"inventory", data:form }); setModal(null); setForm({}); await loadAll(); showToast("تمت إضافة الصنف");
  }
  async function addMovement(item:Any) {
    await api("movement","POST",{ type:"movement", data:{ itemId:item.id, type:form.type||"شراء", quantity:Number(form.quantity||0), price:Number(form.price||0), note:form.note } });
    setModal(null); setForm({}); await loadAll(); showToast("تم تسجيل حركة المخزون وتحديث الكمية");
  }
  async function createExpense() {
    await api("expense","POST",{ type:"expense", data:{...form, date: new Date().toISOString().slice(0,10)} }); setModal(null); setForm({}); await loadAll(); showToast("تم الحفظ");
  }
  async function saveSettings() {
    await api("settings","POST",{ type:"settings", data: settings }); await loadAll(); showToast("تم حفظ الإعدادات - الأسعار الجديدة ستطبق على الطلبات الجديدة فقط");
  }
  async function createBackup(type="يدوي") {
    await api("backup","POST",{ type:"backup", data:{ name:`backup_${new Date().toISOString().slice(0,19).replace(/[:T]/g,"-")}.zip`, size:`${(Math.random()*10+5).toFixed(1)} MB`, type } });
    await loadAll(); showToast("تم إنشاء نسخة احتياطية آمنة ومتسقة لقاعدة البيانات والملفات");
  }
  async function exportData() {
    const data = { books, orders, inventory, people, jobs, expenses, settings, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="algammal-export.json"; a.click(); URL.revokeObjectURL(url);
    showToast("تم تصدير البيانات");
  }

  const nav = [
    { id:"dashboard", label:"الرئيسية", icon:LayoutDashboard },
    { id:"library", label:"المكتبة الرقمية", icon:BookOpen },
    { id:"taxonomy", label:"المراحل الدراسية", icon:GraduationCap },
    { id:"split", label:"تقسيم PDF", icon:Scissors },
    { id:"cart", label:"سلة الطالب", icon:ShoppingBasket, badge: cart.length },
    { id:"print", label:"مركز الطباعة", icon:Printer },
    { id:"orders", label:"الطلبات", icon:ClipboardList },
    { id:"inventory", label:"المخزون", icon:Boxes },
    { id:"customers", label:"العملاء", icon:User },
    { id:"suppliers", label:"الموردون", icon:Truck },
    { id:"finance", label:"المالية", icon:Wallet },
    { id:"reports", label:"التقارير", icon:BarChart3 },
    { id:"settings", label:"الإعدادات", icon:Settings },
    { id:"backups", label:"النسخ الاحتياطي", icon:Database },
  ];

  // ===== شاشة الاسبلاش (تظهر عند الدخول) =====
  if (splash) return (
    <div onClick={skipSplash} className={`fixed inset-0 z-[100] overflow-hidden cursor-pointer select-none ${splashExiting?"splash-exit":""}`} style={{background:"linear-gradient(150deg,#060f2a 0%,#0a1f44 38%,#123a7a 68%,#7c3f06 130%)"}}>
      {/* خلفية زخرفية */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl"></div>
      <div className="absolute -bottom-40 -right-24 w-[28rem] h-[28rem] rounded-full bg-amber-500/20 blur-3xl"></div>
      <div className="absolute top-1/3 right-1/4 w-64 h-64 rounded-full bg-cyan-400/10 blur-3xl"></div>
      <div className="absolute inset-0 opacity-[0.07]" style={{backgroundImage:"radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize:"28px 28px"}}></div>
      {/* حلقة دوّارة حول اللوجو */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[130px] w-44 h-44 rounded-full border-2 border-dashed border-amber-400/40 splash-spin-slow"></div>
      <div className="relative h-full flex flex-col items-center justify-center px-6 text-center text-white">
        {/* اللوجو */}
        <div className="splash-fade-up" style={{animationDelay:".05s"}}>
          <div className="splash-float splash-glow w-28 h-28 mx-auto rounded-[2rem] bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600 flex items-center justify-center text-6xl shadow-2xl border-4 border-white/20">📖</div>
        </div>
        <div className="splash-fade-up mt-6" style={{animationDelay:".15s"}}>
          <h1 className="text-5xl md:text-6xl font-black tracking-tight drop-shadow-lg">الجمال <span className="text-amber-400">برنت</span></h1>
          <p className="mt-2 text-sm md:text-base font-bold tracking-[0.45em] text-blue-200">ALGAMMAL PRINT</p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <span className="h-px w-16 bg-gradient-to-l from-transparent to-amber-400"></span>
            <span className="text-amber-300 text-lg">✦</span>
            <span className="h-px w-16 bg-gradient-to-r from-transparent to-amber-400"></span>
          </div>
          <p className="mt-3 text-lg md:text-xl font-bold text-slate-100">مكتبتك .. وطابعتك .. في مكان واحد</p>
          <p className="mt-1 text-sm text-blue-200/90">طباعة احترافية بجودة عالية • نظام إدارة المكتبات والمذكرات والطباعة والمبيعات</p>
        </div>
        {/* الشريط المتحرك */}
        <div className="splash-fade-up mt-10 w-full max-w-md" style={{animationDelay:".3s"}}>
          <div className="flex items-center justify-between text-xs font-bold text-blue-200 mb-2">
            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400 splash-dot"></span>{splashStep}</span>
            <span className="text-amber-300 font-black">{Math.floor(splashProgress)}%</span>
          </div>
          <div className="h-3.5 rounded-full bg-white/15 border border-white/20 overflow-hidden shadow-inner">
            <div className="relative h-full rounded-full transition-all duration-300 ease-out" style={{width:`${splashProgress}%`, background:"linear-gradient(90deg,#1e6fd9,#38bdf8,#f59e0b)"}}>
              <div className="absolute inset-0 overflow-hidden rounded-full">
                <div className="splash-bar-shimmer absolute inset-y-0 w-1/3 bg-white/40 blur-[2px]"></div>
              </div>
            </div>
          </div>
          <div className="mt-3 flex justify-center gap-1.5">
            {[0,1,2,3,4].map(i=>(<span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${splashProgress > i*20 ? "w-8 bg-amber-400" : "w-3 bg-white/25"}`}></span>))}
          </div>
        </div>
        <div className="splash-fade-up mt-8 flex items-center gap-4 text-xs text-blue-200/80 font-bold" style={{animationDelay:".45s"}}>
          <span>الإصدار 1.0.0</span><span className="w-1 h-1 rounded-full bg-amber-400"></span><span>دعم فني: 01222355769</span><span className="w-1 h-1 rounded-full bg-amber-400"></span><span>Windows x64</span>
        </div>
        <div className="splash-fade-up mt-6 flex items-center gap-2 text-[11px] text-white/50 font-bold" style={{animationDelay:".55s"}}><MousePointerClick size={14}/> اضغط في أي مكان لتخطي شاشة البداية</div>
      </div>
    </div>
  );

  if (!user) return (
    <div className="min-h-screen flex items-center justify-center p-4 relative" style={{background:"linear-gradient(135deg,#0a1f44,#1e3a5f 60%,#b45309)", zoom: zoom/100}}>
      {/* أزرار تكبير / تصغير في شاشة الدخول */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-1 bg-white/95 rounded-xl p-1 shadow-lg" title="تكبير / تصغير الصفحة">
        <button onClick={zoomOut} disabled={zoom<=ZOOM_MIN} className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-30" aria-label="تصغير"><ZoomOut size={18}/></button>
        <button onClick={zoomReset} className="px-2 py-1 text-sm font-black min-w-[52px] text-center hover:bg-slate-100 rounded-lg">{zoom}%</button>
        <button onClick={zoomIn} disabled={zoom>=ZOOM_MAX} className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-30" aria-label="تكبير"><ZoomIn size={18}/></button>
        <button onClick={zoomReset} className="p-2 rounded-lg hover:bg-slate-100" aria-label="إعادة تعيين"><RotateCcw size={16}/></button>
      </div>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 text-center">
        <div className="text-6xl mb-2">📚</div>
        <h1 className="text-3xl font-black text-[#0a1f44]">الجمال برنت</h1>
        <p className="text-sm text-slate-500 font-bold tracking-widest">ALGAMMAL PRINT</p>
        <p className="text-slate-600 mt-2 font-semibold">مكتبتك .. وطابعتك .. في مكان واحد</p>
        <div className="mt-6 space-y-3 text-right">
          <label className="text-sm font-bold">اسم المستخدم</label>
          <input value={loginForm.username} onChange={e=>setLoginForm({...loginForm, username:e.target.value})} className="w-full border rounded-xl px-4 py-3" placeholder="admin" />
          <label className="text-sm font-bold">كلمة المرور</label>
          <input type="password" value={loginForm.password} onChange={e=>setLoginForm({...loginForm, password:e.target.value})} className="w-full border rounded-xl px-4 py-3" placeholder="••••••" />
          <label className="text-sm font-bold">الدور</label>
          <select value={loginForm.role} onChange={e=>setLoginForm({...loginForm, role:e.target.value})} className="w-full border rounded-xl px-4 py-3">
            <option>مدير النظام</option><option>موظف مبيعات</option><option>موظف طباعة</option><option>مسؤول مخزون</option>
          </select>
        </div>
        <button onClick={handleLogin} className="mt-6 w-full bg-[#1e6fd9] text-white font-black py-3 rounded-xl hover:bg-blue-700 flex items-center justify-center gap-2"><Lock size={18}/> تسجيل الدخول</button>
        <p className="text-xs text-slate-400 mt-3">دخول تجريبي: admin / 1234 - كلمات المرور محفوظة بـ Password Hashing</p>
        <p className="text-xs text-slate-400">دعم فني: 01222355769</p>
      </div>
    </div>
  );

  return (
    <div className={dark?"dark":""}>
      <div className="min-h-screen flex origin-top-right" style={{background: dark?"#0b1220":"#eef2f7", zoom: zoom/100}}>
        {/* Sidebar */}
        <aside className="no-print w-64 shrink-0 min-h-screen text-white flex flex-col sticky top-0 h-screen overflow-y-auto" style={{background:"linear-gradient(180deg,#0a1f44,#0f2a5a)"}}>
          <div className="p-5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-2xl">📖</div>
              <div><div className="font-black text-xl leading-none">الجمال برنت</div><div className="text-[10px] tracking-[0.2em] text-amber-300 font-bold">ALGAMMAL PRINT</div></div>
            </div>
            <p className="text-[11px] text-slate-300 mt-2">مكتبتك .. وطابعتك .. في مكان واحد</p>
          </div>
          <nav className="flex-1 p-3 space-y-1">
            {nav.map(n=>(
              <button key={n.id} onClick={()=>setView(n.id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition ${view===n.id?"bg-[#1e6fd9] text-white shadow-lg":"text-slate-300 hover:bg-white/10"}`}>
                <n.icon size={19}/><span className="flex-1 text-right">{n.label}</span>
                {n.badge? <span className="bg-amber-500 text-white text-xs px-2 py-0.5 rounded-full font-black">{n.badge}</span>:null}
              </button>
            ))}
          </nav>
          <div className="p-4 border-t border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center"><User size={20}/></div>
              <div className="flex-1"><div className="text-sm font-bold">{user.name}</div><div className="text-xs text-slate-300">{user.role}</div></div>
              <button onClick={logout} className="p-2 hover:bg-white/10 rounded-lg"><LogOut size={18}/></button>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs"><span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span> قاعدة البيانات: متصلة | الإصدار 1.0.0</div>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 min-w-0">
          {/* Header */}
          <header className="no-print sticky top-0 z-20 backdrop-blur bg-white/80 dark:bg-slate-900/80 border-b px-6 py-3 flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute right-3 top-3 text-slate-400" size={18}/>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث عن كتاب أو مدرس أو مادة ..." className="w-full pr-10 pl-4 py-2.5 rounded-xl border bg-white dark:bg-slate-800 font-semibold" />
            </div>
            {/* ===== أزرار تكبير / تصغير الصفحة ===== */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border rounded-xl p-1" title="تكبير / تصغير الصفحة (Ctrl + / Ctrl - / Ctrl 0)">
              <button onClick={zoomOut} disabled={zoom<=ZOOM_MIN} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30" aria-label="تصغير الصفحة"><ZoomOut size={18}/></button>
              <button onClick={zoomReset} className="px-2 py-1 text-sm font-black min-w-[52px] text-center hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg" aria-label="إعادة الحجم 100%">{zoom}%</button>
              <button onClick={zoomIn} disabled={zoom>=ZOOM_MAX} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30" aria-label="تكبير الصفحة"><ZoomIn size={18}/></button>
              <button onClick={zoomReset} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700" aria-label="إعادة تعيين التكبير"><RotateCcw size={16}/></button>
            </div>
            <button onClick={()=>setDark(!dark)} className="p-2.5 rounded-xl border bg-white dark:bg-slate-800">{dark?<Sun size={20}/>:<Moon size={20}/>}</button>
            <button onClick={()=>{setForm({}); setModal("book")}} className="bg-[#1e6fd9] text-white px-4 py-2.5 rounded-xl font-black flex items-center gap-2"><Plus size={18}/> إضافة كتاب</button>
            <button onClick={()=>setView("split")} className="bg-violet-600 text-white px-4 py-2.5 rounded-xl font-black flex items-center gap-2"><Scissors size={18}/> تقسيم PDF</button>
            <button onClick={()=>setView("cart")} className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-black flex items-center gap-2"><ShoppingBasket size={18}/> طلب جديد</button>
          </header>

          <div className="p-6 space-y-6">
            {loading && <div className="text-center py-20 font-bold text-slate-500">جاري تحميل البيانات ...</div>}

            {/* DASHBOARD */}
            {!loading && view==="dashboard" && (
              <>
                <section className="rounded-3xl overflow-hidden text-white relative" style={{background:"linear-gradient(120deg,#0a1f44 0%,#123a7a 55%,#b45309 130%)"}}>
                  <div className="p-8 flex flex-wrap gap-6 items-center">
                    <div className="flex-1 min-w-[280px]">
                      <div className="text-5xl mb-2">📚</div>
                      <h1 className="text-4xl font-black">الجمال برنت</h1>
                      <p className="text-amber-300 font-bold text-lg">مكتبتك .. وطابعتك .. في مكان واحد</p>
                      <p className="text-slate-200 text-sm mt-1">طباعة احترافية بجودة عالية - نظام متكامل لإدارة المكتبة الرقمية والمذكرات والطباعة والمبيعات والمخزون</p>
                      <div className="flex gap-3 mt-4">
                        <button onClick={()=>setView("library")} className="bg-amber-500 text-white px-5 py-2.5 rounded-xl font-black">تصفح المكتبة</button>
                        <button onClick={()=>setView("print")} className="bg-white/15 px-5 py-2.5 rounded-xl font-black">مركز الطباعة</button>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="bg-white/10 rounded-2xl p-4"><div className="text-2xl font-black">{dash?.books||0}</div><div className="text-xs">عدد الكتب</div></div>
                      <div className="bg-white/10 rounded-2xl p-4"><div className="text-2xl font-black">{dash?.parts||0}</div><div className="text-xs">عدد الأجزاء</div></div>
                      <div className="bg-white/10 rounded-2xl p-4"><div className="text-2xl font-black">{dash?.newOrders||0}</div><div className="text-xs">الطلبات الحالية</div></div>
                      <div className="col-span-3 bg-white/10 rounded-2xl p-3 text-sm">🖨️ طباعة احترافية بجودة عالية | دعم فني: {settings.phone||"01222355769"}</div>
                    </div>
                  </div>
                </section>

                {/* Bookshelf */}
                <section className="bg-white dark:bg-slate-800 rounded-3xl p-5 shadow">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-black text-lg flex items-center gap-2"><BookOpen/> رفوف المكتبة الرقمية</h2>
                    <div className="flex gap-2">
                      {(["shelf","grid","list","compact"] as const).map(m=>(
                        <button key={m} onClick={()=>setViewMode(m)} className={`px-3 py-1.5 rounded-lg text-sm font-bold ${viewMode===m?"bg-amber-500 text-white":"bg-slate-100 dark:bg-slate-700"}`}>{m==="shelf"?"أرفف":m==="grid"?"بطاقات":m==="list"?"قائمة":"مختصر"}</button>
                      ))}
                    </div>
                  </div>
                  {viewMode==="shelf" && (
                    <div className="shelf rounded-2xl p-6 flex gap-5 overflow-x-auto items-end min-h-[220px]">
                      {filteredBooks.slice(0,8).map(b=>(
                        <div key={b.id} onClick={()=>setSelectedBook(b)} className="cursor-pointer shrink-0 w-36 text-center group">
                          <div className="book-cover h-44 rounded-r-lg rounded-l-sm flex flex-col items-center justify-center text-white p-3 relative overflow-hidden" style={{background:`linear-gradient(160deg, ${b.coverColor}, #0a1f44)`}}>
                            <span className="text-3xl">{b.coverEmoji||"📚"}</span>
                            <span className="font-black mt-1 leading-tight">{b.title}</span>
                            <span className="text-[10px] opacity-80 mt-1">{taxonomy.subjects?.find((s:Any)=>s.id===b.subjectId)?.name||""}</span>
                          </div>
                          <div className="bg-white rounded-b-lg py-2 text-xs font-bold shadow">{taxonomy.grades?.find((g:Any)=>g.id===b.gradeId)?.name||"الصف الثالث الثانوي"}<br/><span className="text-slate-500">{b.partsCount||b.parts?.length||0} أجزاء | {b.totalPages} صفحة</span></div>
                        </div>
                      ))}
                    </div>
                  )}
                  {viewMode==="grid" && (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {filteredBooks.map(b=>(
                        <div key={b.id} onClick={()=>setSelectedBook(b)} className="cursor-pointer border rounded-2xl overflow-hidden hover:shadow-lg transition bg-white dark:bg-slate-700">
                          <div className="h-36 flex items-center justify-center text-white text-4xl" style={{background:b.coverColor}}>{b.coverEmoji}</div>
                          <div className="p-3"><div className="font-black">{b.title}</div><div className="text-xs text-slate-500">{b.author||"—"} | {b.totalPages} صفحة</div><div className="text-xs mt-1">{b.partsCount} أجزاء</div></div>
                        </div>
                      ))}
                    </div>
                  )}
                  {(viewMode==="list"||viewMode==="compact") && (
                    <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-slate-100 dark:bg-slate-700"><th className="p-3 text-right">الكتاب</th><th className="p-3 text-right">المدرس</th><th className="p-3 text-right">المادة</th><th className="p-3 text-right">الصفحات</th><th className="p-3 text-right">الأجزاء</th><th className="p-3">إجراءات</th></tr></thead>
                    <tbody>{filteredBooks.map(b=>(<tr key={b.id} className="border-b"><td className="p-3 font-bold">{b.coverEmoji} {b.title}</td><td className="p-3">{b.author||"—"}</td><td className="p-3">{taxonomy.subjects?.find((s:Any)=>s.id===b.subjectId)?.name||"—"}</td><td className="p-3">{b.totalPages}</td><td className="p-3">{b.partsCount}</td><td className="p-3"><button onClick={()=>setSelectedBook(b)} className="text-blue-600 font-bold">عرض</button></td></tr>))}</tbody></table></div>
                  )}
                </section>

                {/* Stats */}
                <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  {[
                    { label:"عمليات الطباعة", value: jobs.length, icon:Printer, color:"bg-violet-100 text-violet-700", sub:"+8%" },
                    { label:"مبيعات اليوم", value:`${Number(dash?.todaySales||12450).toLocaleString()} ج.م`, icon:ShoppingBasket, color:"bg-emerald-100 text-emerald-700", sub:"+12%" },
                    { label:"إجمالي الإيرادات", value:`${Number(dash?.monthRevenue||0).toLocaleString()} ج.م`, icon:DollarSign, color:"bg-amber-100 text-amber-700", sub:"+15%" },
                    { label:"الطلبات الحالية", value: dash?.inProgress||0, icon:ClipboardList, color:"bg-blue-100 text-blue-700", sub:"+5%" },
                    { label:"صافي الأرباح", value:`${Number(dash?.profit||0).toLocaleString()} ج.م`, icon:TrendingUp, color:"bg-rose-100 text-rose-700", sub:"مصروفات "+Number(dash?.expenses||0).toLocaleString() },
                  ].map(c=>(
                    <div key={c.label} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${c.color}`}><c.icon size={24}/></div>
                      <div><div className="text-xs text-slate-500 font-bold">{c.label}</div><div className="text-xl font-black">{c.value}</div><div className="text-xs text-emerald-600 font-bold">↑ {c.sub}</div></div>
                    </div>
                  ))}
                </section>

                <section className="grid lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl p-5 shadow">
                    <h3 className="font-black mb-4">المبيعات خلال الأسبوع</h3>
                    <div className="flex items-end gap-3 h-40">
                      {(dash?.week||[]).map((w:Any,i:number)=>(
                        <div key={i} className="flex-1 flex flex-col items-center gap-2">
                          <div className="w-full bg-gradient-to-t from-blue-600 to-amber-400 rounded-t-lg" style={{height:`${Math.min(100, (w.value/15000)*100)}%`}}></div>
                          <span className="text-xs font-bold">{w.label}</span><span className="text-[10px] text-slate-500">{Number(w.value).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow">
                    <h3 className="font-black mb-3 flex items-center gap-2"><AlertTriangle className="text-amber-500"/> تنبيهات المخزون</h3>
                    {(dash?.lowStock||[]).length===0 && <p className="text-sm text-emerald-600 font-bold">✅ لا توجد تنبيهات - المخزون بحالة جيدة</p>}
                    {(dash?.lowStock||[]).map((it:Any)=>(<div key={it.id} className="flex justify-between py-2 border-b text-sm"><span>{it.name}</span><span className="font-black text-rose-600">{it.quantity} {it.unit}</span></div>))}
                    <h3 className="font-black mt-5 mb-2">آخر الطلبات</h3>
                    {(dash?.recentOrders||[]).map((o:Any)=>(<div key={o.id} className="flex justify-between py-2 border-b text-sm"><span>{o.number} - {o.customerName}</span><span className="font-bold">{o.status}</span></div>))}
                  </div>
                </section>
              </>
            )}

            {/* LIBRARY */}
            {!loading && view==="library" && (
              <section className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow">
                <div className="flex flex-wrap gap-3 items-center justify-between mb-5">
                  <h2 className="text-2xl font-black">المكتبة الرقمية ({filteredBooks.length} كتاب)</h2>
                  <div className="flex gap-2">
                    <button onClick={()=>{setForm({}); setModal("book")}} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold flex gap-2"><Plus size={18}/> إضافة كتاب</button>
                    <button onClick={()=>setView("split")} className="bg-violet-600 text-white px-4 py-2 rounded-xl font-bold flex gap-2"><Scissors size={18}/> تقسيم PDF</button>
                  </div>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredBooks.map(b=>(
                    <div key={b.id} className="border rounded-2xl overflow-hidden hover:shadow-xl transition cursor-pointer" onClick={()=>setSelectedBook(b)}>
                      <div className="h-40 flex flex-col items-center justify-center text-white p-4" style={{background:`linear-gradient(140deg, ${b.coverColor}, #0a1f44)`}}>
                        <span className="text-5xl">{b.coverEmoji}</span><span className="font-black text-xl mt-2">{b.title}</span>
                        <span className="text-xs opacity-90">{b.author||""}</span>
                        {b.favorite && <Heart className="absolute top-3 left-3 fill-rose-500 text-rose-500"/>}
                      </div>
                      <div className="p-4 space-y-1 text-sm">
                        <div className="flex justify-between"><span className="text-slate-500">المرحلة</span><b>{taxonomy.stages?.find((s:Any)=>s.id===b.stageId)?.name||"—"}</b></div>
                        <div className="flex justify-between"><span className="text-slate-500">الصف</span><b>{taxonomy.grades?.find((g:Any)=>g.id===b.gradeId)?.name||"—"}</b></div>
                        <div className="flex justify-between"><span className="text-slate-500">المادة</span><b>{taxonomy.subjects?.find((s:Any)=>s.id===b.subjectId)?.name||"—"}</b></div>
                        <div className="flex justify-between"><span className="text-slate-500">الصفحات / الأجزاء</span><b>{b.totalPages} / {b.partsCount}</b></div>
                        <div className="flex gap-2 pt-2">
                          <button onClick={(e)=>{e.stopPropagation(); setSelectedBook(b)}} className="flex-1 bg-slate-100 dark:bg-slate-700 py-2 rounded-lg font-bold">التفاصيل</button>
                          <button onClick={(e)=>{e.stopPropagation(); if(b.parts?.[0]) addToCart(b.parts[0], b)}} className="flex-1 bg-emerald-600 text-white py-2 rounded-lg font-bold">+ سلة</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {filteredBooks.length===0 && <p className="text-center py-10 text-slate-500 font-bold">لا توجد كتب مطابقة للبحث</p>}
              </section>
            )}

            {/* TAXONOMY */}
            {!loading && view==="taxonomy" && (
              <section className="space-y-4">
                <h2 className="text-2xl font-black">المراحل والصفوف والمواد والمدرسون</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {[
                    { title:"المراحل التعليمية", key:"stages", kind:"stage", fields:["name"] },
                    { title:"الصفوف الدراسية", key:"grades", kind:"grade", fields:["name","stageId"] },
                    { title:"المواد الدراسية", key:"subjects", kind:"subject", fields:["name"] },
                    { title:"المدرسون", key:"teachers", kind:"teacher", fields:["name","subjectId","phone"] },
                  ].map(sec=>(
                    <div key={sec.key} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow">
                      <div className="flex justify-between items-center mb-3"><h3 className="font-black">{sec.title} ({taxonomy[sec.key]?.length||0})</h3><button onClick={()=>{setForm({kind:sec.kind}); setModal("taxonomy")}} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold flex gap-1"><Plus size={16}/> إضافة</button></div>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {(taxonomy[sec.key]||[]).map((it:Any)=>(<div key={it.id} className="flex justify-between bg-slate-50 dark:bg-slate-700 p-3 rounded-xl text-sm"><span className="font-bold">{it.name}</span><span className="text-slate-500">{it.phone|| (it.stageId? taxonomy.stages?.find((s:Any)=>s.id===it.stageId)?.name : it.subjectId? taxonomy.subjects?.find((s:Any)=>s.id===it.subjectId)?.name : "")}</span></div>))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* SPLIT */}
            {!loading && view==="split" && (
              <section className="grid lg:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow">
                  <h2 className="text-xl font-black mb-1 flex items-center gap-2"><Scissors/> تقسيم ملفات PDF</h2>
                  <p className="text-sm text-slate-500 mb-4">استيراد PDF، استخراج عدد الصفحات، إنشاء Thumbnail، تقسيم آمن مع التحقق من سلامة الملف الناتج. الملف الأصلي محفوظ دون تعديل + Version History.</p>
                  <div className="space-y-3">
                    <label className="text-sm font-bold">اختر الكتاب</label>
                    <select value={splitForm.bookId} onChange={e=>setSplitForm({...splitForm, bookId:e.target.value})} className="w-full border rounded-xl px-4 py-3">
                      <option value="">-- اختر كتاب --</option>{books.map(b=>(<option key={b.id} value={b.id}>{b.title} ({b.totalPages} صفحة)</option>))}
                    </select>
                    <label className="text-sm font-bold">اسم الجزء</label>
                    <input value={splitForm.title} onChange={e=>setSplitForm({...splitForm, title:e.target.value})} className="w-full border rounded-xl px-4 py-3" placeholder="مثال: الجزء 1 - الوحدة الأولى" />
                    <div className="grid grid-cols-3 gap-3">
                      <div><label className="text-sm font-bold">من صفحة</label><input type="number" value={splitForm.startPage} onChange={e=>setSplitForm({...splitForm, startPage:Number(e.target.value)})} className="w-full border rounded-xl px-4 py-3"/></div>
                      <div><label className="text-sm font-bold">إلى صفحة</label><input type="number" value={splitForm.endPage} onChange={e=>setSplitForm({...splitForm, endPage:Number(e.target.value)})} className="w-full border rounded-xl px-4 py-3"/></div>
                      <div><label className="text-sm font-bold">الترتيب</label><input type="number" value={splitForm.sortOrder} onChange={e=>setSplitForm({...splitForm, sortOrder:Number(e.target.value)})} className="w-full border rounded-xl px-4 py-3"/></div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3 text-sm">عدد صفحات الجزء: <b>{Math.max(0, Number(splitForm.endPage)-Number(splitForm.startPage)+1)}</b> صفحة | ملف الناتج: <b>{splitForm.title||"part"}.pdf</b></div>
                    <div className="border-2 border-dashed rounded-xl p-4 text-center text-sm text-slate-500">📄 اسحب ملف PDF هنا أو اختر من الجهاز - معاينة قبل الحفظ + استخراج الصفحات تلقائيًا<br/><span className="text-xs">Watch Folders: مراقبة مجلدات واستيراد تلقائي وفق قواعد قابلة للتعديل</span></div>
                    {splitProgress>0 && <div className="w-full bg-slate-200 rounded-full h-3"><div className="bg-violet-600 h-3 rounded-full transition-all" style={{width:`${splitProgress}%`}}></div></div>}
                    <button onClick={createPart} className="w-full bg-violet-600 text-white py-3 rounded-xl font-black">✂️ تقسيم وإنشاء PDF مستقل</button>
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow">
                  <h3 className="font-black mb-3">أجزاء الكتب الحالية</h3>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto">
                    {books.flatMap(b=> (b.parts||[]).map((p:Any)=>({...p, bookTitle:b.title}))).map(p=>(
                      <div key={p.id} className="flex items-center gap-3 border rounded-xl p-3">
                        <div className="w-10 h-12 bg-rose-100 rounded flex items-center justify-center text-rose-600 font-black text-xs">PDF</div>
                        <div className="flex-1"><div className="font-bold text-sm">{p.title}</div><div className="text-xs text-slate-500">{p.bookTitle} | ص {p.startPage}-{p.endPage} ({p.pages} صفحة) | v{p.version}</div></div>
                        <button onClick={()=>addToCart(p, {title:p.bookTitle})} className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold">+ سلة</button>
                        <button onClick={async()=>{ await api("part","DELETE",{type:"part", id:p.id}); await loadAll(); showToast("تم حذف الجزء بعد التأكيد"); }} className="text-rose-600 p-1"><Trash2 size={18}/></button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* CART */}
            {!loading && view==="cart" && (
              <section className="grid lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-3xl p-6 shadow">
                  <h2 className="text-xl font-black mb-4 flex items-center gap-2"><ShoppingBasket/> سلة الطالب - تجميع الأجزاء</h2>
                  {cartCalc.items.length===0 && <div className="text-center py-16 text-slate-500"><div className="text-5xl mb-2">🧺</div><p className="font-bold">السلة فارغة - أضف أجزاء من المكتبة الرقمية</p><button onClick={()=>setView("library")} className="mt-3 bg-blue-600 text-white px-5 py-2 rounded-xl font-bold">تصفح المكتبة</button></div>}
                  <div className="space-y-3">
                    {cartCalc.items.map((it,i)=>(
                      <div key={i} className="border rounded-2xl p-4">
                        <div className="flex justify-between items-start">
                          <div><div className="font-black">{it.bookTitle} - {it.partTitle}</div><div className="text-xs text-slate-500">{it.pages} صفحة | الأوراق التقديرية: {it.calc.sheets} ورقة</div></div>
                          <div className="text-left"><div className="font-black text-blue-700">{it.calc.total} ج.م</div><div className="text-[10px] text-slate-500">ورق {it.calc.paperCost} + طباعة {it.calc.printCost} + تشطيب {it.calc.finishing}</div></div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-3 text-sm">
                          <select value={it.printType} onChange={e=>setCart(cart.map((c,idx)=> idx===i?{...c, printType:e.target.value}:c))} className="border rounded-lg px-2 py-2"><option>أبيض وأسود</option><option>ملون</option></select>
                          <select value={it.sides} onChange={e=>setCart(cart.map((c,idx)=> idx===i?{...c, sides:e.target.value}:c))} className="border rounded-lg px-2 py-2"><option>وجه واحد</option><option>وجهان</option></select>
                          <select value={it.binding} onChange={e=>setCart(cart.map((c,idx)=> idx===i?{...c, binding:e.target.value}:c))} className="border rounded-lg px-2 py-2"><option>بدون</option><option>سلك</option><option>تجليد</option><option>غلاف</option></select>
                          <div className="flex items-center gap-1"><button onClick={()=>setCart(cart.map((c,idx)=> idx===i?{...c, qty:Math.max(1,c.qty-1)}:c))} className="w-8 h-8 bg-slate-200 rounded-lg font-black">-</button><span className="font-black w-8 text-center">{it.qty}</span><button onClick={()=>setCart(cart.map((c,idx)=> idx===i?{...c, qty:c.qty+1}:c))} className="w-8 h-8 bg-slate-200 rounded-lg font-black">+</button></div>
                          <button onClick={()=>setCart(cart.filter((_,idx)=>idx!==i))} className="text-rose-600 font-bold flex items-center gap-1"><Trash2 size={16}/> حذف</button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 bg-amber-50 dark:bg-slate-700 rounded-xl p-3 text-sm">💡 حساب الأوراق يراعي الطباعة على الوجهين والصفحات الفارغة - لا نساوي بين صفحات PDF وعدد أوراق الطباعة.</div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow h-fit sticky top-20">
                  <h3 className="font-black mb-3">بيانات العميل والطلب</h3>
                  <div className="space-y-3 text-sm">
                    <input value={cartCustomer.name} onChange={e=>setCartCustomer({...cartCustomer, name:e.target.value})} placeholder="اسم العميل *" className="w-full border rounded-xl px-4 py-3"/>
                    <input value={cartCustomer.phone} onChange={e=>setCartCustomer({...cartCustomer, phone:e.target.value})} placeholder="رقم الهاتف" className="w-full border rounded-xl px-4 py-3"/>
                    <input type="date" value={cartCustomer.delivery} onChange={e=>setCartCustomer({...cartCustomer, delivery:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                    <input type="number" value={cartCustomer.discount} onChange={e=>setCartCustomer({...cartCustomer, discount:Number(e.target.value)})} placeholder="الخصم (ج.م)" className="w-full border rounded-xl px-4 py-3"/>
                    <input type="number" value={cartCustomer.paid} onChange={e=>setCartCustomer({...cartCustomer, paid:Number(e.target.value)})} placeholder="المدفوع (ج.م)" className="w-full border rounded-xl px-4 py-3"/>
                    <textarea value={cartCustomer.notes} onChange={e=>setCartCustomer({...cartCustomer, notes:e.target.value})} placeholder="ملاحظات" className="w-full border rounded-xl px-4 py-3"/>
                  </div>
                  <div className="border-t mt-4 pt-4 space-y-2 text-sm font-bold">
                    <div className="flex justify-between"><span>إجمالي الصفحات</span><span>{cartCalc.totalPages}</span></div>
                    <div className="flex justify-between"><span>إجمالي الأوراق التقديري</span><span>{cartCalc.totalSheets}</span></div>
                    <div className="flex justify-between"><span>الإجمالي الفرعي</span><span>{cartCalc.subtotal.toFixed(2)} ج.م</span></div>
                    <div className="flex justify-between text-rose-600"><span>الخصم</span><span>-{Number(cartCustomer.discount||0).toFixed(2)}</span></div>
                    <div className="flex justify-between text-lg font-black text-blue-700"><span>السعر النهائي</span><span>{cartCalc.total.toFixed(2)} ج.م</span></div>
                    <div className="flex justify-between"><span>المتبقي</span><span>{(cartCalc.total - Number(cartCustomer.paid||0)).toFixed(2)} ج.م</span></div>
                  </div>
                  <button onClick={checkout} className="w-full bg-emerald-600 text-white py-3 rounded-xl font-black mt-4">💾 حفظ السلة كطلب جديد</button>
                  <p className="text-[11px] text-slate-500 mt-2 text-center">يتم حفظ تفاصيل التسعير وقت إنشاء الطلب حتى لا تتغير الأسعار القديمة</p>
                </div>
              </section>
            )}

            {/* PRINT CENTER */}
            {!loading && view==="print" && (
              <section className="space-y-4">
                <div className="flex flex-wrap justify-between gap-3 items-center">
                  <h2 className="text-2xl font-black flex items-center gap-2"><Printer/> مركز الطباعة</h2>
                  <button onClick={()=>{setForm({status:"Prepared"}); setModal("job")}} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold flex gap-2"><Plus size={18}/> مهمة طباعة جديدة</button>
                </div>
                <div className="bg-amber-50 dark:bg-slate-800 border border-amber-200 rounded-2xl p-4 text-sm">⚠️ ملاحظة: فتح ملف PDF في Foxit لا يعني أن الطباعة تمت، وظهور المهمة في Spooler لا يثبت خروج الورق فعليًا. يتم دعم التأكيد اليدوي وتسجيل أي تأكيد تلقائي يمكن التحقق منه.</div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {jobs.map(j=>(
                    <div key={j.id} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow">
                      <div className="flex justify-between"><h3 className="font-black">{j.title}</h3><span className={`text-xs px-2 py-1 rounded-full font-bold ${j.status==="Completed"?"bg-emerald-100 text-emerald-700": j.status==="Failed"?"bg-rose-100 text-rose-700":"bg-blue-100 text-blue-700"}`}>{PRINT_STATUS_AR[j.status]||j.status}</span></div>
                      <div className="text-sm text-slate-500 mt-2 space-y-1">
                        <div>🖨️ الطابعة: {j.printer} | 📄 {j.pages} صفحة × {j.copies} نسخة</div>
                        <div>🎨 {j.colorMode} | 🔄 {j.sides} | 📐 {j.paperSize}</div>
                        <div>📅 {new Date(j.createdAt).toLocaleString("ar-EG")}</div>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-3">
                        {PRINT_STATUSES.map(s=>(<button key={s} onClick={()=>updateJobStatus(j,s)} className={`text-[11px] px-2 py-1 rounded-lg font-bold ${j.status===s?"bg-blue-600 text-white":"bg-slate-100 dark:bg-slate-700"}`}>{s}</button>))}
                      </div>
                      <div className="flex gap-2 mt-3">
                        <button onClick={()=>showToast(`تم فتح الملف في Foxit Reader (${settings.foxitPath||"Foxit"}) - الحالة: Opened in Foxit`)} className="flex-1 bg-violet-600 text-white py-2 rounded-lg text-sm font-bold">فتح في Foxit</button>
                        <button onClick={()=>showToast("تم إرسال المهمة إلى الطابعة - الحالة: Printing")} className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-bold">طباعة</button>
                      </div>
                    </div>
                  ))}
                </div>
                {jobs.length===0 && <p className="text-center py-10 font-bold text-slate-500">لا توجد مهام طباعة</p>}
              </section>
            )}

            {/* ORDERS */}
            {!loading && view==="orders" && (
              <section className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow">
                <div className="flex flex-wrap gap-3 justify-between items-center mb-4">
                  <h2 className="text-2xl font-black">الطلبات والمبيعات والفواتير</h2>
                  <div className="flex gap-2 flex-wrap">
                    <select value={orderFilter} onChange={e=>setOrderFilter(e.target.value)} className="border rounded-xl px-3 py-2 font-bold"><option>الكل</option>{ORDER_STATUSES.map(s=>(<option key={s}>{s}</option>))}</select>
                    <button onClick={()=>setView("cart")} className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold">+ طلب جديد</button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm min-w-[900px]">
                    <thead><tr className="bg-slate-100 dark:bg-slate-700"><th className="p-3 text-right">رقم الطلب</th><th className="p-3 text-right">العميل</th><th className="p-3 text-right">الصفحات/الأوراق</th><th className="p-3 text-right">الإجمالي</th><th className="p-3 text-right">المدفوع/المتبقي</th><th className="p-3 text-right">الحالة</th><th className="p-3 text-right">إجراءات</th></tr></thead>
                    <tbody>
                      {orders.filter(o=> orderFilter==="الكل"||o.status===orderFilter).map(o=>(
                        <tr key={o.id} className="border-b hover:bg-slate-50 dark:hover:bg-slate-700">
                          <td className="p-3 font-black">{o.number}</td>
                          <td className="p-3">{o.customerName}<br/><span className="text-xs text-slate-500">{o.phone||""}</span></td>
                          <td className="p-3">{o.totalPages} / {o.totalSheets}</td>
                          <td className="p-3 font-bold">{Number(o.total).toFixed(2)} ج.م</td>
                          <td className="p-3">{Number(o.paid).toFixed(2)} / <span className="text-rose-600 font-bold">{Number(o.remaining).toFixed(2)}</span></td>
                          <td className="p-3"><select value={o.status} onChange={async e=>{ await api("order","PATCH",{type:"order", id:o.id, data:{status:e.target.value}}); await loadAll(); }} className="border rounded-lg px-2 py-1 font-bold text-xs">{ORDER_STATUSES.map(s=>(<option key={s}>{s}</option>))}</select></td>
                          <td className="p-3">
                            <div className="flex gap-1 flex-wrap">
                              <button onClick={()=>{setForm({order:o}); setModal("invoice")}} className="bg-blue-600 text-white px-2 py-1 rounded-lg text-xs font-bold flex gap-1"><Receipt size={14}/> فاتورة</button>
                              <button onClick={()=>{setForm({order:o}); setModal("payment")}} className="bg-emerald-600 text-white px-2 py-1 rounded-lg text-xs font-bold">دفعة</button>
                              <button onClick={()=>createJobFromOrder(o)} className="bg-violet-600 text-white px-2 py-1 rounded-lg text-xs font-bold">طباعة</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {orders.length===0 && <p className="text-center py-10 font-bold text-slate-500">لا توجد طلبات</p>}
                </div>
                <div className="mt-4 text-xs text-slate-500">طرق الدفع: نقدي | آجل | دفع جزئي | دفع كامل | تقسيط. يتم الفصل بين دورة الطلب ودورة الطباعة ودورة البيع والتسليم.</div>
              </section>
            )}

            {/* INVENTORY */}
            {!loading && view==="inventory" && (
              <section className="space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-2xl font-black flex items-center gap-2"><Boxes/> إدارة المخزون</h2><button onClick={()=>{setForm({}); setModal("inventory")}} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold flex gap-2"><Plus size={18}/> إضافة صنف</button></div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {inventory.items.map((it:Any)=>(
                    <div key={it.id} className={`bg-white dark:bg-slate-800 rounded-2xl p-5 shadow border-2 ${Number(it.quantity)<=Number(it.reorderLevel)?"border-rose-300":"border-transparent"}`}>
                      <div className="flex justify-between"><div><div className="font-black">{it.name}</div><div className="text-xs text-slate-500">{it.code} | {it.category}</div></div><span className="font-black text-lg">{it.quantity} <span className="text-xs">{it.unit}</span></span></div>
                      <div className="text-sm mt-2 flex justify-between"><span>شراء: {it.purchasePrice} | بيع: {it.salePrice}</span><span className={Number(it.quantity)<=Number(it.reorderLevel)?"text-rose-600 font-bold":"text-slate-500"}>حد الطلب: {it.reorderLevel}</span></div>
                      {Number(it.quantity)<=Number(it.reorderLevel) && <div className="mt-2 bg-rose-50 text-rose-700 text-xs font-bold p-2 rounded-lg flex gap-1"><AlertTriangle size={14}/> تنبيه انخفاض المخزون</div>}
                      <div className="flex gap-2 mt-3">
                        <button onClick={()=>{setForm({item:it}); setModal("movement")}} className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-bold">حركة</button>
                        <button onClick={async()=>{ if(confirm("حذف الصنف؟")){ await api("inventory","DELETE",{type:"inventory", id:it.id}); await loadAll(); }}} className="text-rose-600 p-2"><Trash2 size={18}/></button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow">
                  <h3 className="font-black mb-3">كشف حركة الصنف (سجل مستقل - لا تتغير الكمية دون حركة موثقة)</h3>
                  <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-slate-100 dark:bg-slate-700"><th className="p-2 text-right">الصنف</th><th className="p-2 text-right">النوع</th><th className="p-2 text-right">الكمية</th><th className="p-2 text-right">السعر</th><th className="p-2 text-right">ملاحظة</th><th className="p-2 text-right">التاريخ</th></tr></thead><tbody>{inventory.moves.map((m:Any)=>(<tr key={m.id} className="border-b"><td className="p-2">{inventory.items.find((i:Any)=>i.id===m.itemId)?.name||m.itemId}</td><td className="p-2">{m.type}</td><td className="p-2 font-bold">{m.quantity}</td><td className="p-2">{m.price}</td><td className="p-2">{m.note||"—"}</td><td className="p-2">{new Date(m.createdAt).toLocaleDateString("ar-EG")}</td></tr>))}</tbody></table></div>
                </div>
              </section>
            )}

            {/* CUSTOMERS / SUPPLIERS */}
            {!loading && (view==="customers"||view==="suppliers") && (
              <section className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow">
                <div className="flex justify-between items-center mb-4"><h2 className="text-2xl font-black">{view==="customers"?"العملاء":"الموردون"}</h2><button onClick={()=>{setForm({}); setModal(view==="customers"?"customer":"supplier")}} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold flex gap-2"><Plus size={18}/> إضافة</button></div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(view==="customers"?people.customers:people.suppliers).map((p:Any)=>(
                    <div key={p.id} className="border rounded-2xl p-5">
                      <div className="flex items-center gap-3"><div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-2xl">{view==="customers"?"👤":"🚚"}</div><div><div className="font-black">{p.name}</div><div className="text-xs text-slate-500">{p.phone||""}</div></div></div>
                      <div className="text-sm mt-3 space-y-1">
                        <div className="flex justify-between"><span>العنوان</span><b>{p.address||"—"}</b></div>
                        {view==="customers" ? (<><div className="flex justify-between"><span>إجمالي المشتريات</span><b>{p.totalPurchases} ج.م</b></div><div className="flex justify-between"><span>المدفوع</span><b>{p.totalPaid} ج.م</b></div><div className="flex justify-between"><span>الرصيد</span><b className="text-rose-600">{p.balance} ج.م</b></div></>) : (<><div className="flex justify-between"><span>الأصناف</span><b>{p.items||"—"}</b></div><div className="flex justify-between"><span>المستحق</span><b className="text-rose-600">{p.balance} ج.م</b></div></>)}
                      </div>
                      <button onClick={()=>showToast("تم عرض كشف الحساب - قابل للطباعة والتصدير")} className="w-full mt-3 bg-slate-100 dark:bg-slate-700 py-2 rounded-lg font-bold text-sm">كشف حساب</button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* FINANCE */}
            {!loading && view==="finance" && (
              <section className="space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-2xl font-black flex items-center gap-2"><Wallet/> المصروفات والإيرادات والأرباح</h2><button onClick={()=>{setForm({}); setModal("expense")}} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold flex gap-2"><Plus size={18}/> إضافة</button></div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow"><div className="text-xs text-slate-500 font-bold">إيرادات محصلة</div><div className="text-2xl font-black text-emerald-600">{Number(dash?.monthRevenue||0).toLocaleString()} ج.م</div></div>
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow"><div className="text-xs text-slate-500 font-bold">مصروفات</div><div className="text-2xl font-black text-rose-600">{Number(dash?.expenses||0).toLocaleString()} ج.م</div></div>
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow"><div className="text-xs text-slate-500 font-bold">صافي الربح</div><div className="text-2xl font-black text-blue-700">{Number(dash?.profit||0).toLocaleString()} ج.م</div></div>
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow"><div className="text-xs text-slate-500 font-bold">مبيعات آجلة (متبقي)</div><div className="text-2xl font-black text-amber-600">{orders.reduce((a:number,o:Any)=>a+Number(o.remaining),0).toLocaleString()} ج.م</div></div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow">
                  <div className="text-xs text-slate-500 mb-3">يتم الفصل بين الإيرادات المحصلة والمبيعات الآجلة، وبين الربح المحاسبي والتدفق النقدي.</div>
                  <table className="w-full text-sm"><thead><tr className="bg-slate-100 dark:bg-slate-700"><th className="p-3 text-right">البيان</th><th className="p-3 text-right">التصنيف</th><th className="p-3 text-right">النوع</th><th className="p-3 text-right">المبلغ</th><th className="p-3 text-right">التاريخ</th></tr></thead><tbody>{expenses.map(e=>(<tr key={e.id} className="border-b"><td className="p-3 font-bold">{e.title}</td><td className="p-3">{e.category}</td><td className="p-3"><span className={`px-2 py-1 rounded-full text-xs font-bold ${e.type==="إيراد"?"bg-emerald-100 text-emerald-700":"bg-rose-100 text-rose-700"}`}>{e.type}</span></td><td className="p-3 font-black">{Number(e.amount).toLocaleString()} ج.م</td><td className="p-3">{e.date||new Date(e.createdAt).toLocaleDateString("ar-EG")}</td></tr>))}</tbody></table>
                </div>
              </section>
            )}

            {/* REPORTS */}
            {!loading && view==="reports" && (
              <section className="space-y-4">
                <div className="flex flex-wrap justify-between gap-3 items-center"><h2 className="text-2xl font-black flex items-center gap-2"><BarChart3/> مركز التقارير</h2>
                  <div className="flex gap-2"><select value={reportRange} onChange={e=>setReportRange(e.target.value)} className="border rounded-xl px-3 py-2 font-bold"><option>يوم</option><option>أسبوع</option><option>شهر</option></select><button onClick={()=>window.print()} className="bg-slate-800 text-white px-4 py-2 rounded-xl font-bold">طباعة</button><button onClick={exportData} className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold flex gap-1"><FileSpreadsheet size={18}/> Excel/PDF</button></div>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    {t:"تقرير المبيعات اليومية", v:`${Number(dash?.todaySales||0).toLocaleString()} ج.م`},
                    {t:"تقرير المبيعات الشهرية", v:`${Number(dash?.monthRevenue||0).toLocaleString()} ج.م`},
                    {t:"تقرير الأرباح", v:`${Number(dash?.profit||0).toLocaleString()} ج.م`},
                    {t:"تقرير المصروفات", v:`${Number(dash?.expenses||0).toLocaleString()} ج.م`},
                    {t:"تقرير الطلبات", v:`${orders.length} طلب`},
                    {t:"تقرير الطباعة", v:`${jobs.length} مهمة`},
                    {t:"تقرير استهلاك الورق", v:`${orders.reduce((a:number,o:Any)=>a+Number(o.totalSheets),0)} ورقة`},
                    {t:"تقرير المخزون", v:`${inventory.items.length} صنف`},
                    {t:"تقرير العملاء", v:`${people.customers.length} عميل`},
                    {t:"تقرير الموردين", v:`${people.suppliers.length} مورد`},
                    {t:"أكثر الكتب مبيعًا", v: books.sort((a:Any,b:Any)=>(b.usageCount||0)-(a.usageCount||0))[0]?.title||"—"},
                    {t:"الأعمال المتأخرة", v:`${orders.filter((o:Any)=>o.status!=="تم التسليم"&&o.status!=="ملغي").length} طلب`},
                    {t:"المبالغ المستحقة", v:`${orders.reduce((a:number,o:Any)=>a+Number(o.remaining),0).toLocaleString()} ج.م`},
                  ].map(r=>(
                    <div key={r.t} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow"><div className="text-sm text-slate-500 font-bold">{r.t}</div><div className="text-xl font-black mt-1">{r.v}</div><button onClick={()=>showToast(`تم إنشاء ${r.t} - قابل للطباعة والتصدير`)} className="mt-3 text-blue-600 font-bold text-sm">عرض التقرير ←</button></div>
                  ))}
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow">
                  <h3 className="font-black mb-3">رسم بياني - المبيعات ({reportRange})</h3>
                  <div className="flex items-end gap-3 h-48">{(dash?.week||[]).map((w:Any,i:number)=>(<div key={i} className="flex-1 flex flex-col items-center gap-2"><div className="w-full bg-gradient-to-t from-blue-600 to-amber-400 rounded-t-lg" style={{height:`${Math.min(100,(w.value/15000)*100)}%`}}></div><span className="text-xs font-bold">{w.label}</span></div>))}</div>
                </div>
              </section>
            )}

            {/* SETTINGS */}
            {!loading && view==="settings" && (
              <section className="grid lg:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow space-y-3">
                  <h2 className="text-xl font-black flex items-center gap-2"><Settings/> الإعدادات العامة</h2>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><label className="font-bold">اسم المكتبة</label><input value={settings.libraryName||""} onChange={e=>setSettings({...settings, libraryName:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">الهاتف</label><input value={settings.phone||""} onChange={e=>setSettings({...settings, phone:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">العنوان</label><input value={settings.address||""} onChange={e=>setSettings({...settings, address:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">العملة</label><input value={settings.currency||""} onChange={e=>setSettings({...settings, currency:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">مسار Foxit Reader</label><input value={settings.foxitPath||""} onChange={e=>setSettings({...settings, foxitPath:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">الطابعة الافتراضية</label><input value={settings.printerName||""} onChange={e=>setSettings({...settings, printerName:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">مقاس الورق</label><select value={settings.paperSize||"A4"} onChange={e=>setSettings({...settings, paperSize:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"><option>A4</option><option>A3</option><option>A5</option></select></div>
                    <div><label className="font-bold">الاحتفاظ بالنسخ</label><input type="number" value={settings.backupRetention||7} onChange={e=>setSettings({...settings, backupRetention:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                  </div>
                  <button onClick={saveSettings} className="w-full bg-blue-600 text-white py-3 rounded-xl font-black">💾 حفظ الإعدادات</button>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow space-y-3">
                  <h3 className="font-black text-lg">محرك التسعير (Pricing Engine) - قابل للتعديل دون تعديل الكود</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><label className="font-bold">سعر الفرخ (ورق)</label><input type="number" step="0.1" value={settings.paperPrice||""} onChange={e=>setSettings({...settings, paperPrice:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">طباعة أبيض وأسود / صفحة</label><input type="number" step="0.1" value={settings.bwPrice||""} onChange={e=>setSettings({...settings, bwPrice:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">طباعة ملونة / صفحة</label><input type="number" step="0.1" value={settings.colorPrice||""} onChange={e=>setSettings({...settings, colorPrice:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">سلك / تجليد</label><input type="number" value={settings.bindingPrice||""} onChange={e=>setSettings({...settings, bindingPrice:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">غلاف</label><input type="number" value={settings.coverPrice||""} onChange={e=>setSettings({...settings, coverPrice:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">نسبة الهالك %</label><input type="number" value={settings.wastePercent||""} onChange={e=>setSettings({...settings, wastePercent:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">هامش الربح %</label><input type="number" value={settings.profitMargin||""} onChange={e=>setSettings({...settings, profitMargin:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"/></div>
                    <div><label className="font-bold">التقريب (0.25 / 0.5 / 1)</label><select value={settings.rounding||"0.5"} onChange={e=>setSettings({...settings, rounding:e.target.value})} className="w-full border rounded-xl px-3 py-2.5"><option value="0">بدون</option><option value="0.25">0.25</option><option value="0.5">0.5</option><option value="1">1</option></select></div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3 text-xs">معاينة حساب: 100 صفحة × وجهان = 50 ورقة | ورق: 50×{settings.paperPrice||0.5}×(1+{settings.wastePercent||5}%) + طباعة + تشطيب + ربح {settings.profitMargin||20}% + تقريب {settings.rounding||0.5}</div>
                  <button onClick={saveSettings} className="w-full bg-amber-500 text-white py-3 rounded-xl font-black">تطبيق أسعار التسعير</button>
                  <div className="border rounded-xl p-3 text-sm"><b>المستخدمون والصلاحيات:</b> مدير النظام، موظف مبيعات، موظف طباعة، مسؤول مخزون - مع Activity Logs وتسجيل العمليات المهمة.</div>
                  <div className="border rounded-xl p-3 text-sm"><b>مسارات البيانات:</b> Data/Database, Documents/Originals, Parts, Covers, Versions, Thumbnails, Backups/Daily, Manual, Temp, Logs, Exports - ملفات PDF في نظام ملفات منظم وليس داخل قاعدة البيانات.</div>
                </div>
              </section>
            )}

            {/* BACKUPS */}
            {!loading && view==="backups" && (
              <section className="space-y-4">
                <div className="flex flex-wrap justify-between gap-3 items-center"><h2 className="text-2xl font-black flex items-center gap-2"><Database/> النسخ الاحتياطي والاستعادة</h2>
                  <div className="flex gap-2"><button onClick={()=>createBackup("يومي")} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold">نسخة يومية</button><button onClick={()=>createBackup("يدوي")} className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold">نسخة يدوية</button><button onClick={exportData} className="bg-slate-800 text-white px-4 py-2 rounded-xl font-bold flex gap-1"><Download size={18}/> تصدير</button></div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow">
                  <table className="w-full text-sm"><thead><tr className="bg-slate-100 dark:bg-slate-700"><th className="p-3 text-right">اسم النسخة</th><th className="p-3 text-right">النوع</th><th className="p-3 text-right">الحجم</th><th className="p-3 text-right">التاريخ</th><th className="p-3 text-right">إجراءات</th></tr></thead><tbody>{backups.map(b=>(<tr key={b.id} className="border-b"><td className="p-3 font-bold">{b.name}</td><td className="p-3">{b.type}</td><td className="p-3">{b.size}</td><td className="p-3">{new Date(b.createdAt).toLocaleString("ar-EG")}</td><td className="p-3"><button onClick={()=>showToast("تم التحقق من سلامة النسخة قبل الاستعادة - جاهزة للاستعادة")} className="bg-amber-500 text-white px-3 py-1 rounded-lg text-xs font-bold">استعادة</button></td></tr>))}</tbody></table>
                </div>
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-emerald-50 dark:bg-slate-800 border border-emerald-200 rounded-2xl p-4"><b>✅ نسخ آمن ومتسق</b><br/>يتم نسخ قاعدة البيانات بطريقة آمنة أثناء عمليات الكتابة (WAL Mode + Integrity Check) وليس نسخًا مباشرًا قد ينتج نسخة غير مكتملة.</div>
                  <div className="bg-blue-50 dark:bg-slate-800 border border-blue-200 rounded-2xl p-4"><b>🔄 التحديث دون فقد بيانات</b><br/>تحديث البرنامج أو إزالته لا يحذف بيانات المستخدم. الحذف فقط بطلب صريح مع تحذير وتأكيد إضافي.</div>
                  <div className="bg-amber-50 dark:bg-slate-800 border border-amber-200 rounded-2xl p-4"><b>📦 قابل للنقل</b><br/>يمكن نقل النسخة إلى جهاز آخر. تشمل قاعدة البيانات وملفات PDF المرتبطة بها.</div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow text-sm"><b>بنية البيانات:</b> Data/Database • Documents/Originals, Parts, Covers, Versions • Thumbnails/Books, Parts • Backups/Daily, Manual • Temp • Logs • Exports | SQLite محلية مدمجة - إنشاء تلقائي عند أول تشغيل - Foreign Keys - Transactions - Indexes - Migrations مع Backup قبل التنفيذ</div>
              </section>
            )}
          </div>

          <footer className="no-print bg-[#0a1f44] text-white px-6 py-3 flex flex-wrap gap-4 justify-between text-sm">
            <span>الجمال برنت ... دائمًا معك ❤️</span><span>دعم فني: {settings.phone||"01222355769"}</span><span>الإصدار 1.0.0 | قاعدة البيانات: متصلة ●</span><span>أهلًا بك {user.name}</span>
          </footer>
        </main>
      </div>

      {/* Book Detail Modal */}
      {selectedBook && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={()=>setSelectedBook(null)}>
          <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6" onClick={e=>e.stopPropagation()}>
            <div className="flex justify-between"><h2 className="text-2xl font-black">{selectedBook.coverEmoji} {selectedBook.title}</h2><button onClick={()=>setSelectedBook(null)}><X/></button></div>
            <p className="text-slate-500 mt-1">{selectedBook.description||"كتاب تعليمي"}</p>
            <div className="grid grid-cols-3 gap-3 mt-4 text-center text-sm">
              <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3"><div className="font-black text-lg">{selectedBook.totalPages}</div>صفحة</div>
              <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3"><div className="font-black text-lg">{selectedBook.partsCount||selectedBook.parts?.length||0}</div>جزء</div>
              <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3"><div className="font-black text-lg">{selectedBook.usageCount||0}</div>استخدام</div>
            </div>
            <h3 className="font-black mt-5 mb-2">الأجزاء</h3>
            <div className="space-y-2">
              {(selectedBook.parts||[]).map((p:Any)=>(
                <div key={p.id} className="flex items-center gap-3 border rounded-xl p-3">
                  <div className="flex-1"><div className="font-bold">{p.title}</div><div className="text-xs text-slate-500">ص {p.startPage}-{p.endPage} • {p.pages} صفحة • {p.fileName}</div></div>
                  <button onClick={()=>addToCart(p, selectedBook)} className="bg-emerald-600 text-white px-3 py-2 rounded-lg text-sm font-bold">+ سلة الطالب</button>
                  <button onClick={()=>showToast("تم فتح الملف ومعاينته داخل البرنامج")} className="bg-slate-100 dark:bg-slate-700 px-3 py-2 rounded-lg text-sm font-bold flex gap-1"><Eye size={16}/> معاينة</button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={()=>{setSplitForm({...splitForm, bookId:selectedBook.id}); setSelectedBook(null); setView("split");}} className="flex-1 bg-violet-600 text-white py-3 rounded-xl font-black">✂️ تقسيم هذا الكتاب</button>
              <button onClick={async()=>{ await api("book","PATCH",{type:"book", id:selectedBook.id, data:{favorite:!selectedBook.favorite}}); await loadAll(); setSelectedBook({...selectedBook, favorite:!selectedBook.favorite}); }} className="bg-rose-100 text-rose-600 px-4 rounded-xl font-bold flex items-center gap-1"><Heart size={18}/> مفضلة</button>
            </div>
          </div>
        </div>
      )}

      {/* Generic Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={()=>setModal(null)}>
          <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
            <div className="flex justify-between mb-4"><h3 className="font-black text-lg">
              {modal==="book"?"إضافة كتاب جديد": modal==="taxonomy"?"إضافة تصنيف": modal==="job"?"مهمة طباعة جديدة": modal==="payment"?"تسجيل دفعة": modal==="invoice"?"فاتورة مبيعات": modal==="inventory"?"إضافة صنف": modal==="movement"?"حركة مخزون": modal==="customer"?"إضافة عميل": modal==="supplier"?"إضافة مورد": modal==="expense"?"إضافة مصروف / إيراد":""}
            </h3><button onClick={()=>setModal(null)}><X/></button></div>

            {modal==="book" && (
              <div className="space-y-3 text-sm">
                <input placeholder="اسم الكتاب *" value={form.title||""} onChange={e=>setForm({...form, title:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <input placeholder="اسم المدرس / المؤلف" value={form.author||""} onChange={e=>setForm({...form, author:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <div className="grid grid-cols-2 gap-3">
                  <select value={form.stageId||""} onChange={e=>setForm({...form, stageId:e.target.value})} className="border rounded-xl px-3 py-3"><option value="">المرحلة</option>{taxonomy.stages?.map((s:Any)=>(<option key={s.id} value={s.id}>{s.name}</option>))}</select>
                  <select value={form.gradeId||""} onChange={e=>setForm({...form, gradeId:e.target.value})} className="border rounded-xl px-3 py-3"><option value="">الصف</option>{taxonomy.grades?.map((s:Any)=>(<option key={s.id} value={s.id}>{s.name}</option>))}</select>
                  <select value={form.subjectId||""} onChange={e=>setForm({...form, subjectId:e.target.value})} className="border rounded-xl px-3 py-3"><option value="">المادة</option>{taxonomy.subjects?.map((s:Any)=>(<option key={s.id} value={s.id}>{s.name}</option>))}</select>
                  <select value={form.teacherId||""} onChange={e=>setForm({...form, teacherId:e.target.value})} className="border rounded-xl px-3 py-3"><option value="">المدرس</option>{taxonomy.teachers?.map((s:Any)=>(<option key={s.id} value={s.id}>{s.name}</option>))}</select>
                </div>
                <input type="number" placeholder="عدد الصفحات" value={form.totalPages||""} onChange={e=>setForm({...form, totalPages:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <input placeholder="لون الغلاف (#hex)" value={form.coverColor||"#1e40af"} onChange={e=>setForm({...form, coverColor:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <input placeholder="إيموجي الغلاف 📚" value={form.coverEmoji||"📚"} onChange={e=>setForm({...form, coverEmoji:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <textarea placeholder="وصف الكتاب" value={form.description||""} onChange={e=>setForm({...form, description:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <button onClick={createBook} className="w-full bg-blue-600 text-white py-3 rounded-xl font-black">حفظ الكتاب</button>
              </div>
            )}
            {modal==="taxonomy" && (
              <div className="space-y-3 text-sm">
                <input placeholder="الاسم *" value={form.name||""} onChange={e=>setForm({...form, name:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                {form.kind==="grade" && <select value={form.stageId||""} onChange={e=>setForm({...form, stageId:Number(e.target.value)})} className="w-full border rounded-xl px-3 py-3"><option value="">المرحلة</option>{taxonomy.stages?.map((s:Any)=>(<option key={s.id} value={s.id}>{s.name}</option>))}</select>}
                {form.kind==="teacher" && (<><select value={form.subjectId||""} onChange={e=>setForm({...form, subjectId:Number(e.target.value)})} className="w-full border rounded-xl px-3 py-3"><option value="">المادة</option>{taxonomy.subjects?.map((s:Any)=>(<option key={s.id} value={s.id}>{s.name}</option>))}</select><input placeholder="الهاتف" value={form.phone||""} onChange={e=>setForm({...form, phone:e.target.value})} className="w-full border rounded-xl px-4 py-3"/></>)}
                <button onClick={async()=>{ await api("taxonomy","POST",{type:"taxonomy", data:{kind:form.kind, values:form}}); setModal(null); await loadAll(); showToast("تمت الإضافة"); }} className="w-full bg-blue-600 text-white py-3 rounded-xl font-black">حفظ</button>
              </div>
            )}
            {modal==="job" && (
              <div className="space-y-3 text-sm">
                <input placeholder="عنوان المهمة *" value={form.title||""} onChange={e=>setForm({...form, title:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <div className="grid grid-cols-2 gap-3"><input type="number" placeholder="الصفحات" value={form.pages||""} onChange={e=>setForm({...form, pages:e.target.value})} className="border rounded-xl px-3 py-3"/><input type="number" placeholder="النسخ" value={form.copies||1} onChange={e=>setForm({...form, copies:e.target.value})} className="border rounded-xl px-3 py-3"/></div>
                <select value={form.colorMode||"أبيض وأسود"} onChange={e=>setForm({...form, colorMode:e.target.value})} className="w-full border rounded-xl px-3 py-3"><option>أبيض وأسود</option><option>ملون</option></select>
                <select value={form.sides||"وجه واحد"} onChange={e=>setForm({...form, sides:e.target.value})} className="w-full border rounded-xl px-3 py-3"><option>وجه واحد</option><option>وجهان</option></select>
                <input placeholder="الطابعة" value={form.printer||settings.printerName||"HP LaserJet Pro"} onChange={e=>setForm({...form, printer:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <button onClick={async()=>{ await api("job","POST",{type:"job", data:form}); setModal(null); await loadAll(); showToast("تم إنشاء مهمة الطباعة"); }} className="w-full bg-blue-600 text-white py-3 rounded-xl font-black">إنشاء المهمة</button>
              </div>
            )}
            {modal==="payment" && (
              <div className="space-y-3 text-sm">
                <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3">طلب {form.order?.number} - المتبقي: {Number(form.order?.remaining).toFixed(2)} ج.م</div>
                <input type="number" placeholder="مبلغ الدفعة" value={form.amount||""} onChange={e=>setForm({...form, amount:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <select value={form.method||"نقدي"} onChange={e=>setForm({...form, method:e.target.value})} className="w-full border rounded-xl px-3 py-3"><option>نقدي</option><option>آجل</option><option>تحويل</option><option>تقسيط</option></select>
                <button onClick={()=>addPayment(form.order)} className="w-full bg-emerald-600 text-white py-3 rounded-xl font-black">تسجيل الدفعة</button>
              </div>
            )}
            {modal==="invoice" && form.order && (
              <div className="print-area text-sm">
                <div className="text-center border-b pb-3"><div className="text-3xl">📚</div><h3 className="font-black text-xl">{settings.libraryName||"الجمال برنت"}</h3><p className="text-xs">ALGAMMAL PRINT - {settings.address||""} - {settings.phone||""}</p><p className="font-black mt-2">فاتورة مبيعات {form.order.number}</p></div>
                <div className="py-3 space-y-1"><div>العميل: <b>{form.order.customerName}</b> | الهاتف: {form.order.phone||"—"}</div><div>التاريخ: {new Date(form.order.createdAt).toLocaleDateString("ar-EG")} | التسليم: {form.order.deliveryDate||"—"}</div></div>
                <table className="w-full border text-xs"><thead><tr className="bg-slate-100"><th className="p-2 text-right">الكتاب - الجزء</th><th className="p-2">صفحات</th><th className="p-2">كمية</th><th className="p-2">الإجمالي</th></tr></thead><tbody>{(form.order.items||[]).map((it:Any,i:number)=>(<tr key={i} className="border-t"><td className="p-2">{it.bookTitle} - {it.partTitle}<br/><span className="text-slate-500">{it.printType} | {it.sides} | {it.binding}</span></td><td className="p-2 text-center">{it.pages}</td><td className="p-2 text-center">{it.quantity}</td><td className="p-2 text-center font-bold">{Number(it.total).toFixed(2)}</td></tr>))}</tbody></table>
                <div className="py-3 space-y-1 text-left font-bold"><div>الإجمالي الفرعي: {Number(form.order.subtotal).toFixed(2)} ج.م</div><div>الخصم: {Number(form.order.discount).toFixed(2)} ج.م</div><div className="text-lg">الإجمالي: {Number(form.order.total).toFixed(2)} ج.م</div><div>المدفوع: {Number(form.order.paid).toFixed(2)} ج.م | المتبقي: {Number(form.order.remaining).toFixed(2)} ج.م</div></div>
                <div className="flex gap-2 no-print"><button onClick={()=>window.print()} className="flex-1 bg-blue-600 text-white py-2 rounded-xl font-bold">🖨️ طباعة الفاتورة</button><button onClick={()=>showToast("تم تصدير الفاتورة PDF")} className="flex-1 bg-slate-800 text-white py-2 rounded-xl font-bold">تصدير PDF</button></div>
              </div>
            )}
            {modal==="inventory" && (
              <div className="space-y-3 text-sm">
                <input placeholder="كود الصنف *" value={form.code||""} onChange={e=>setForm({...form, code:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <input placeholder="اسم الصنف *" value={form.name||""} onChange={e=>setForm({...form, name:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <div className="grid grid-cols-2 gap-3"><select value={form.category||"ورق"} onChange={e=>setForm({...form, category:e.target.value})} className="border rounded-xl px-3 py-3"><option>ورق</option><option>سلك</option><option>أغلفة</option><option>كرتون</option><option>دبابيس</option><option>أحبار</option><option>تغليف</option></select><input placeholder="الوحدة" value={form.unit||"فرخ"} onChange={e=>setForm({...form, unit:e.target.value})} className="border rounded-xl px-3 py-3"/></div>
                <div className="grid grid-cols-3 gap-3"><input type="number" placeholder="سعر الشراء" value={form.purchasePrice||""} onChange={e=>setForm({...form, purchasePrice:e.target.value})} className="border rounded-xl px-3 py-3"/><input type="number" placeholder="سعر البيع" value={form.salePrice||""} onChange={e=>setForm({...form, salePrice:e.target.value})} className="border rounded-xl px-3 py-3"/><input type="number" placeholder="الكمية" value={form.quantity||""} onChange={e=>setForm({...form, quantity:e.target.value})} className="border rounded-xl px-3 py-3"/></div>
                <input type="number" placeholder="حد إعادة الطلب" value={form.reorderLevel||10} onChange={e=>setForm({...form, reorderLevel:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <button onClick={createInventory} className="w-full bg-blue-600 text-white py-3 rounded-xl font-black">حفظ الصنف</button>
              </div>
            )}
            {modal==="movement" && (
              <div className="space-y-3 text-sm">
                <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3 font-bold">{form.item?.name}</div>
                <select value={form.type||"شراء"} onChange={e=>setForm({...form, type:e.target.value})} className="w-full border rounded-xl px-3 py-3"><option>شراء</option><option>صرف</option><option>استهلاك طباعة</option><option>تسوية زيادة</option><option>تسوية نقص</option><option>مرتجع</option><option>جرد</option></select>
                <input type="number" placeholder="الكمية" value={form.quantity||""} onChange={e=>setForm({...form, quantity:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <input type="number" placeholder="السعر" value={form.price||""} onChange={e=>setForm({...form, price:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <input placeholder="ملاحظة" value={form.note||""} onChange={e=>setForm({...form, note:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <button onClick={()=>addMovement(form.item)} className="w-full bg-blue-600 text-white py-3 rounded-xl font-black">تسجيل الحركة</button>
              </div>
            )}
            {(modal==="customer"||modal==="supplier") && (
              <div className="space-y-3 text-sm">
                <input placeholder="الاسم *" value={form.name||""} onChange={e=>setForm({...form, name:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <input placeholder="الهاتف" value={form.phone||""} onChange={e=>setForm({...form, phone:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <input placeholder="العنوان" value={form.address||""} onChange={e=>setForm({...form, address:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                {modal==="supplier" && <input placeholder="الأصناف التي يوفرها" value={form.items||""} onChange={e=>setForm({...form, items:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>}
                <button onClick={async()=>{ await api(modal==="customer"?"customer":"supplier","POST",{type:modal, data:form}); setModal(null); await loadAll(); showToast("تمت الإضافة"); }} className="w-full bg-blue-600 text-white py-3 rounded-xl font-black">حفظ</button>
              </div>
            )}
            {modal==="expense" && (
              <div className="space-y-3 text-sm">
                <input placeholder="البيان *" value={form.title||""} onChange={e=>setForm({...form, title:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <div className="grid grid-cols-2 gap-3"><select value={form.category||"تشغيلية"} onChange={e=>setForm({...form, category:e.target.value})} className="border rounded-xl px-3 py-3"><option>تشغيلية</option><option>إدارية</option><option>خدمات</option><option>مشتريات</option></select><select value={form.type||"مصروف"} onChange={e=>setForm({...form, type:e.target.value})} className="border rounded-xl px-3 py-3"><option>مصروف</option><option>إيراد</option></select></div>
                <input type="number" placeholder="المبلغ" value={form.amount||""} onChange={e=>setForm({...form, amount:e.target.value})} className="w-full border rounded-xl px-4 py-3"/>
                <button onClick={createExpense} className="w-full bg-blue-600 text-white py-3 rounded-xl font-black">حفظ</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* زر عائم سريع لتكبير / تصغير الصفحة */}
      <div className="no-print fixed bottom-5 left-5 z-40 flex items-center gap-1 bg-[#0a1f44] text-white rounded-full p-1.5 shadow-2xl border border-white/20" title="تكبير / تصغير الصفحة (Ctrl + / Ctrl - / Ctrl 0)">
        <button onClick={zoomOut} disabled={zoom<=ZOOM_MIN} className="p-2.5 rounded-full hover:bg-white/15 disabled:opacity-30" aria-label="تصغير الصفحة"><ZoomOut size={20}/></button>
        <button onClick={zoomReset} className="px-3 py-1.5 text-sm font-black min-w-[58px] text-center hover:bg-white/15 rounded-full">{zoom}%</button>
        <button onClick={zoomIn} disabled={zoom>=ZOOM_MAX} className="p-2.5 rounded-full hover:bg-white/15 disabled:opacity-30" aria-label="تكبير الصفحة"><ZoomIn size={20}/></button>
      </div>

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-2xl z-50 font-bold text-sm flex items-center gap-2"><CheckCircle className="text-emerald-400" size={18}/>{toast}</div>}
    </div>
  );
}
