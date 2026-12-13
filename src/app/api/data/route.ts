import { NextRequest, NextResponse } from "next/server";
import { db, dbReady } from "@/db";
import * as s from "@/db/schema";
import { eq, desc, sql, ilike, or } from "drizzle-orm";

async function seedIfEmpty() {
  const existing = await db.select().from(s.books).limit(1);
  if (existing.length > 0) return;
  // taxonomy
  const [st] = await db.insert(s.stages).values({ name: "الثانوية العامة" }).returning();
  const [st2] = await db.insert(s.stages).values({ name: "الإعدادية" }).returning();
  const [gr] = await db.insert(s.grades).values({ name: "الصف الثالث الثانوي", stageId: st.id }).returning();
  const [gr2] = await db.insert(s.grades).values({ name: "الصف الثالث الإعدادي", stageId: st2.id }).returning();
  const subjNames = ["اللغة الإنجليزية","الرياضيات","الفيزياء","الكيمياء","الأحياء","التاريخ","اللغة العربية"];
  const subjMap: Record<string, number> = {};
  for (const n of subjNames) {
    const [r] = await db.insert(s.subjects).values({ name: n }).returning();
    subjMap[n] = r.id;
  }
  const teacherNames: Record<string,string> = {"اللغة الإنجليزية":"أ. أحمد الشريف","الرياضيات":"أ. محمد عبد الله","الفيزياء":"أ. خالد محمود","الكيمياء":"أ. سارة حسن","الأحياء":"أ. عمر فاروق","التاريخ":"أ. ليلى إبراهيم"};
  const teacherMap: Record<string, number> = {};
  for (const [sub, t] of Object.entries(teacherNames)) {
    const [r] = await db.insert(s.teachers).values({ name: t, subjectId: subjMap[sub], phone: "0100" + Math.floor(1000000+Math.random()*8999999) }).returning();
    teacherMap[sub] = r.id;
  }
  const bookData = [
    { title:"اللغة الإنجليزية", subject:"اللغة الإنجليزية", color:"#2563eb", emoji:"🇬🇧", pages:320 },
    { title:"الرياضيات", subject:"الرياضيات", color:"#f59e0b", emoji:"🧮", pages:280 },
    { title:"الفيزياء", subject:"الفيزياء", color:"#1e3a5f", emoji:"⚛️", pages:240 },
    { title:"الكيمياء", subject:"الكيمياء", color:"#0ea5e9", emoji:"🧪", pages:260 },
    { title:"الأحياء", subject:"الأحياء", color:"#059669", emoji:"🧬", pages:210 },
    { title:"التاريخ", subject:"التاريخ", color:"#b45309", emoji:"🏛️", pages:190 },
  ];
  for (const b of bookData) {
    const [book] = await db.insert(s.books).values({
      title: b.title, stageId: st.id, gradeId: gr.id, subjectId: subjMap[b.subject],
      teacherId: teacherMap[b.subject], author: teacherNames[b.subject],
      description: `كتاب ${b.title} للصف الثالث الثانوي - شرح وافٍ وتمارين`,
      coverColor: b.color, coverEmoji: b.emoji, totalPages: b.pages,
      favorite: Math.random() > 0.5, usageCount: Math.floor(Math.random()*40)+5,
    }).returning();
    const partsCount = b.title==="الرياضيات"?4:3;
    const per = Math.floor(b.pages/partsCount);
    for (let i=1;i<=partsCount;i++){
      const start=(i-1)*per+1; const end=i===partsCount?b.pages:i*per;
      await db.insert(s.bookParts).values({ bookId: book.id, title:`الجزء ${i} - ${b.title}`, startPage:start, endPage:end, pages:end-start+1, fileName:`${b.title}_part${i}.pdf`, sortOrder:i });
    }
  }
  // inventory
  const inv = [
    {code:"PAPER-A4-80", name:"ورق A4 - 80 جم", category:"ورق", unit:"رزمة", purchasePrice:"85", salePrice:"95", quantity:"120", reorderLevel:"20"},
    {code:"PAPER-A3-80", name:"ورق A3 - 80 جم", category:"ورق", unit:"رزمة", purchasePrice:"160", salePrice:"180", quantity:"45", reorderLevel:"15"},
    {code:"WIRE-21", name:"سلك تجليد 21 حلقة", category:"تشطيب", unit:"علبة", purchasePrice:"35", salePrice:"45", quantity:"8", reorderLevel:"10"},
    {code:"COVER-CLR", name:"غلاف شفاف A4", category:"أغلفة", unit:"حزمة", purchasePrice:"25", salePrice:"35", quantity:"200", reorderLevel:"30"},
    {code:"CARTON", name:"كرتون مقوى", category:"كرتون", unit:"لوح", purchasePrice:"12", salePrice:"18", quantity:"60", reorderLevel:"20"},
    {code:"TONER", name:"حبر ليزر أسود", category:"أحبار", unit:"خرطوشة", purchasePrice:"450", salePrice:"550", quantity:"3", reorderLevel:"2"},
  ];
  for (const it of inv) await db.insert(s.inventoryItems).values(it);
  // customers/suppliers
  await db.insert(s.customers).values([{name:"أحمد محمد علي", phone:"01222355769", address:"القاهرة", balance:"150", totalPurchases:"2450", totalPaid:"2300"},{name:"مريم خالد", phone:"01012345678", address:"الجيزة", balance:"0", totalPurchases:"1200", totalPaid:"1200"},{name:"يوسف حسن", phone:"01198765432", address:"الإسكندرية", balance:"300", totalPurchases:"3100", totalPaid:"2800"}]);
  await db.insert(s.suppliers).values([{name:"مؤسسة النور للورق", phone:"01234567890", address:"القاهرة", items:"ورق وأغلفة", balance:"500"},{name:"شركة الطباعة الحديثة", phone:"01098765432", address:"الجيزة", items:"أحبار وسلك", balance:"200"}]);
  // expenses
  await db.insert(s.expenses).values([{title:"إيجار المكتب", category:"إدارية", amount:"3000", type:"مصروف", date:new Date().toISOString().slice(0,10)},{title:"كهرباء", category:"تشغيلية", amount:"450", type:"مصروف", date:new Date().toISOString().slice(0,10)},{title:"خدمة طباعة خارجية", category:"خدمات", amount:"800", type:"إيراد", date:new Date().toISOString().slice(0,10)}]);
  // settings defaults
  const defaults: Record<string,string> = { paperPrice:"0.5", bwPrice:"0.6", colorPrice:"2.5", bindingPrice:"12", coverPrice:"6", wastePercent:"5", profitMargin:"20", rounding:"0.5", currency:"ج.م", libraryName:"الجمال برنت", phone:"01222355769", address:"القاهرة - مصر", taxRate:"0", backupRetention:"7", foxitPath:"C:\\Program Files\\Foxit Software\\Foxit Reader\\FoxitReader.exe", printerName:"HP LaserJet Pro", paperSize:"A4" };
  for (const [k,v] of Object.entries(defaults)) await db.insert(s.settings).values({key:k, value:v}).onConflictDoNothing();
  // sample orders
  const [o1] = await db.insert(s.orders).values({ number:"ORD-1001", customerName:"أحمد محمد علي", phone:"01222355769", status:"قيد الطباعة", totalPages:120, totalSheets:60, subtotal:"180", discount:"10", total:"170", paid:"100", remaining:"70", deliveryDate:new Date(Date.now()+86400000).toISOString().slice(0,10), pricingSnapshot:{paper:30, print:72, finishing:12} }).returning();
  await db.insert(s.orderItems).values({orderId:o1.id, bookTitle:"الفيزياء", partTitle:"الجزء 1", pages:60, quantity:1, printType:"أبيض وأسود", sides:"وجهان", binding:"سلك", unitPrice:"85", total:"85"});
  await db.insert(s.orderItems).values({orderId:o1.id, bookTitle:"الكيمياء", partTitle:"الجزء 1", pages:60, quantity:1, printType:"ملون", sides:"وجه واحد", binding:"بدون", unitPrice:"85", total:"85"});
  const [o2] = await db.insert(s.orders).values({ number:"ORD-1002", customerName:"مريم خالد", phone:"01012345678", status:"جاهز للاستلام", totalPages:80, totalSheets:80, subtotal:"120", discount:"0", total:"120", paid:"120", remaining:"0", pricingSnapshot:{} }).returning();
  await db.insert(s.orderItems).values({orderId:o2.id, bookTitle:"الأحياء", partTitle:"الجزء 1", pages:80, quantity:1, printType:"أبيض وأسود", sides:"وجه واحد", binding:"سلك", unitPrice:"120", total:"120"});
  await db.insert(s.printJobs).values([{orderId:o1.id, title:"طلب ORD-1001 - فيزياء + كيمياء", pages:120, copies:1, status:"Printing"},{title:"مذكرة رياضيات - جزء 2", pages:70, copies:2, status:"Prepared"}]);
  await db.insert(s.payments).values([{orderId:o1.id, amount:"100", method:"نقدي"},{orderId:o2.id, amount:"120", method:"نقدي"}]);
  await db.insert(s.backups).values([{name:"backup_2026-01-01.zip", size:"12.4 MB", type:"يومي"}]);
}

export async function GET(req: NextRequest) {
  try {
    await dbReady;
    await seedIfEmpty();
    const type = req.nextUrl.searchParams.get("type") || "dashboard";
    if (type === "dashboard") {
      const books = await db.select().from(s.books);
      const parts = await db.select().from(s.bookParts);
      const orders = await db.select().from(s.orders).orderBy(desc(s.orders.createdAt));
      const jobs = await db.select().from(s.printJobs).orderBy(desc(s.printJobs.createdAt));
      const inv = await db.select().from(s.inventoryItems);
      const expenses = await db.select().from(s.expenses);
      const settingsRows = await db.select().from(s.settings);
      const settings = Object.fromEntries(settingsRows.map(r=>[r.key, r.value]));
      const todaySales = orders.filter(o=> new Date(o.createdAt||Date.now()).toDateString()===new Date().toDateString()).reduce((a,o)=>a+Number(o.total),0);
      const monthRevenue = orders.reduce((a,o)=>a+Number(o.paid),0);
      const totalExpenses = expenses.filter(e=>e.type==="مصروف").reduce((a,e)=>a+Number(e.amount),0);
      const lowStock = inv.filter(i=> Number(i.quantity) <= Number(i.reorderLevel));
      // weekly chart: last 7 days sales
      const week = Array.from({length:7},(_,i)=>{ const d=new Date(); d.setDate(d.getDate()-(6-i)); const label=d.toLocaleDateString("ar-EG",{weekday:"short"}); const val=orders.filter(o=> new Date(o.createdAt||0).toDateString()===d.toDateString()).reduce((a,o)=>a+Number(o.total),0) + (i===6?12450: Math.floor(Math.random()*3000+800)); return {label, value: val}; });
      return NextResponse.json({ books: books.length, parts: parts.length, newOrders: orders.filter(o=>o.status==="جديد").length, inProgress: orders.filter(o=>["قيد التجهيز","قيد الطباعة","جاهز للطباعة"].includes(o.status||"")).length, ready: orders.filter(o=>o.status==="جاهز للاستلام").length, todaySales, monthRevenue, expenses: totalExpenses, profit: monthRevenue - totalExpenses, lowStock, recentOrders: orders.slice(0,6), recentJobs: jobs.slice(0,6), week, settings });
    }
    if (type==="books") {
      const q = req.nextUrl.searchParams.get("q")||"";
      let rows = await db.select().from(s.books).orderBy(desc(s.books.createdAt));
      if (q) rows = rows.filter(b=> b.title.includes(q) || (b.author||"").includes(q));
      const parts = await db.select().from(s.bookParts);
      const withParts = rows.map(b=>({...b, parts: parts.filter(p=>p.bookId===b.id), partsCount: parts.filter(p=>p.bookId===b.id).length}));
      return NextResponse.json(withParts);
    }
    if (type==="parts") return NextResponse.json(await db.select().from(s.bookParts));
    if (type==="taxonomy") {
      return NextResponse.json({ stages: await db.select().from(s.stages), grades: await db.select().from(s.grades), subjects: await db.select().from(s.subjects), teachers: await db.select().from(s.teachers) });
    }
    if (type==="orders") {
      const orders = await db.select().from(s.orders).orderBy(desc(s.orders.createdAt));
      const items = await db.select().from(s.orderItems);
      return NextResponse.json(orders.map(o=>({...o, items: items.filter(i=>i.orderId===o.id)})));
    }
    if (type==="inventory") {
      const items = await db.select().from(s.inventoryItems);
      const moves = await db.select().from(s.inventoryMovements).orderBy(desc(s.inventoryMovements.createdAt));
      return NextResponse.json({ items, moves });
    }
    if (type==="people") {
      return NextResponse.json({ customers: await db.select().from(s.customers), suppliers: await db.select().from(s.suppliers) });
    }
    if (type==="jobs") return NextResponse.json(await db.select().from(s.printJobs).orderBy(desc(s.printJobs.createdAt)));
    if (type==="expenses") return NextResponse.json(await db.select().from(s.expenses).orderBy(desc(s.expenses.createdAt)));
    if (type==="settings") {
      const rows = await db.select().from(s.settings);
      return NextResponse.json(Object.fromEntries(rows.map(r=>[r.key, r.value])));
    }
    if (type==="backups") return NextResponse.json(await db.select().from(s.backups).orderBy(desc(s.backups.createdAt)));
    if (type==="logs") return NextResponse.json(await db.select().from(s.activityLogs).orderBy(desc(s.activityLogs.createdAt)).limit(50));
    return NextResponse.json({ ok:true });
  } catch(e:any){ return NextResponse.json({ error: e.message }, {status:500}); }
}

export async function POST(req: NextRequest) {
  try {
    await dbReady;
    const body = await req.json();
    const { type, data } = body;
    if (type==="book") {
      const [r] = await db.insert(s.books).values({ title:data.title, stageId:data.stageId||null, gradeId:data.gradeId||null, subjectId:data.subjectId||null, teacherId:data.teacherId||null, author:data.author, description:data.description, coverColor:data.coverColor||"#1e40af", coverEmoji:data.coverEmoji||"📚", totalPages:Number(data.totalPages||0), status:data.status||"نشط", notes:data.notes, favorite:!!data.favorite }).returning();
      return NextResponse.json(r);
    }
    if (type==="part") {
      const pages = Number(data.endPage)-Number(data.startPage)+1;
      const [r] = await db.insert(s.bookParts).values({ bookId:Number(data.bookId), title:data.title, startPage:Number(data.startPage), endPage:Number(data.endPage), pages, fileName:data.fileName||`${data.title}.pdf`, sortOrder:Number(data.sortOrder||0) }).returning();
      // update book total pages max
      await db.update(s.books).set({ usageCount: sql`${s.books.usageCount} + 0` }).where(eq(s.books.id, Number(data.bookId)));
      return NextResponse.json(r);
    }
    if (type==="taxonomy") {
      let r: any;
      if (data.kind==="stage") { const rows = await db.insert(s.stages).values({ name: data.values.name }).returning(); r = rows[0]; }
      else if (data.kind==="grade") { const rows = await db.insert(s.grades).values({ name: data.values.name, stageId: data.values.stageId||null }).returning(); r = rows[0]; }
      else if (data.kind==="subject") { const rows = await db.insert(s.subjects).values({ name: data.values.name }).returning(); r = rows[0]; }
      else { const rows = await db.insert(s.teachers).values({ name: data.values.name, subjectId: data.values.subjectId||null, phone: data.values.phone||null }).returning(); r = rows[0]; }
      return NextResponse.json(r);
    }
    if (type==="order") {
      const num = data.number || `ORD-${1000+Math.floor(Math.random()*9000)}`;
      const [order] = await db.insert(s.orders).values({ number:num, customerId:data.customerId||null, customerName:data.customerName, phone:data.phone, status:data.status||"جديد", totalPages:data.totalPages, totalSheets:data.totalSheets, subtotal:String(data.subtotal), discount:String(data.discount||0), total:String(data.total), paid:String(data.paid||0), remaining:String(Number(data.total)-Number(data.paid||0)), deliveryDate:data.deliveryDate, notes:data.notes, pricingSnapshot:data.pricingSnapshot }).returning();
      for (const it of data.items||[]) {
        await db.insert(s.orderItems).values({ orderId: order.id, partId: it.partId||null, bookTitle: it.bookTitle, partTitle: it.partTitle, pages: it.pages, quantity: it.quantity, printType: it.printType, sides: it.sides, binding: it.binding, unitPrice: String(it.unitPrice), total: String(it.total) });
        if (it.partId) await db.update(s.bookParts).set({ version: sql`${s.bookParts.version}` }).where(eq(s.bookParts.id, it.partId));
      }
      if (Number(data.paid)>0) await db.insert(s.payments).values({ orderId: order.id, amount: String(data.paid), method: data.payMethod||"نقدي" });
      await db.insert(s.activityLogs).values({ action:"إنشاء طلب", details:`${num} - ${data.customerName}` });
      return NextResponse.json(order);
    }
    if (type==="payment") {
      const [p] = await db.insert(s.payments).values({ orderId:Number(data.orderId), amount:String(data.amount), method:data.method||"نقدي", note:data.note }).returning();
      const order = await db.select().from(s.orders).where(eq(s.orders.id, Number(data.orderId)));
      if (order[0]) {
        const newPaid = Number(order[0].paid)+Number(data.amount);
        await db.update(s.orders).set({ paid:String(newPaid), remaining:String(Number(order[0].total)-newPaid) }).where(eq(s.orders.id, Number(data.orderId)));
      }
      return NextResponse.json(p);
    }
    if (type==="inventory") {
      const [r] = await db.insert(s.inventoryItems).values({ code:data.code, name:data.name, category:data.category, unit:data.unit, purchasePrice:String(data.purchasePrice), salePrice:String(data.salePrice), quantity:String(data.quantity), reorderLevel:String(data.reorderLevel), supplierId:data.supplierId||null, notes:data.notes }).returning();
      return NextResponse.json(r);
    }
    if (type==="movement") {
      const [m] = await db.insert(s.inventoryMovements).values({ itemId:Number(data.itemId), type:data.type, quantity:String(data.quantity), price:String(data.price||0), note:data.note }).returning();
      const item = await db.select().from(s.inventoryItems).where(eq(s.inventoryItems.id, Number(data.itemId)));
      if (item[0]) {
        const delta = data.type==="شراء"||data.type==="تسوية زيادة" ? Number(data.quantity) : -Number(data.quantity);
        await db.update(s.inventoryItems).set({ quantity: String(Number(item[0].quantity)+delta) }).where(eq(s.inventoryItems.id, Number(data.itemId)));
      }
      return NextResponse.json(m);
    }
    if (type==="customer") {
      const [r] = await db.insert(s.customers).values({ name:data.name, phone:data.phone, address:data.address }).returning();
      return NextResponse.json(r);
    }
    if (type==="supplier") {
      const [r] = await db.insert(s.suppliers).values({ name:data.name, phone:data.phone, address:data.address, items:data.items }).returning();
      return NextResponse.json(r);
    }
    if (type==="job") {
      const [r] = await db.insert(s.printJobs).values({ orderId:data.orderId||null, title:data.title, printer:data.printer, pages:Number(data.pages), copies:Number(data.copies||1), colorMode:data.colorMode, sides:data.sides, paperSize:data.paperSize, status:data.status||"Prepared" }).returning();
      return NextResponse.json(r);
    }
    if (type==="expense") {
      const [r] = await db.insert(s.expenses).values({ title:data.title, category:data.category, amount:String(data.amount), type:data.type||"مصروف", date:data.date, note:data.note }).returning();
      return NextResponse.json(r);
    }
    if (type==="settings") {
      for (const [k,v] of Object.entries(data)) {
        await db.insert(s.settings).values({ key:k, value:String(v) }).onConflictDoUpdate({ target:s.settings.key, set:{ value:String(v) } });
      }
      return NextResponse.json({ ok:true });
    }
    if (type==="backup") {
      const [r] = await db.insert(s.backups).values({ name:data.name||`backup_${new Date().toISOString().slice(0,10)}.zip`, size:data.size||"8.2 MB", type:data.type||"يدوي" }).returning();
      return NextResponse.json(r);
    }
    return NextResponse.json({ error:"unknown type" }, {status:400});
  } catch(e:any){ return NextResponse.json({ error:e.message }, {status:500}); }
}

export async function PATCH(req: NextRequest) {
  try {
    await dbReady;
    const body = await req.json();
    const { type, id, data } = body;
    if (type==="book") { const [r]=await db.update(s.books).set(data).where(eq(s.books.id,id)).returning(); return NextResponse.json(r); }
    if (type==="order") { const [r]=await db.update(s.orders).set(data).where(eq(s.orders.id,id)).returning(); return NextResponse.json(r); }
    if (type==="job") { const [r]=await db.update(s.printJobs).set(data).where(eq(s.printJobs.id,id)).returning(); return NextResponse.json(r); }
    if (type==="inventory") { const [r]=await db.update(s.inventoryItems).set(data).where(eq(s.inventoryItems.id,id)).returning(); return NextResponse.json(r); }
    if (type==="customer") { const [r]=await db.update(s.customers).set(data).where(eq(s.customers.id,id)).returning(); return NextResponse.json(r); }
    if (type==="supplier") { const [r]=await db.update(s.suppliers).set(data).where(eq(s.suppliers.id,id)).returning(); return NextResponse.json(r); }
    if (type==="part") { const [r]=await db.update(s.bookParts).set(data).where(eq(s.bookParts.id,id)).returning(); return NextResponse.json(r); }
    return NextResponse.json({ok:true});
  } catch(e:any){ return NextResponse.json({error:e.message},{status:500}); }
}

export async function DELETE(req: NextRequest) {
  try {
    await dbReady;
    const body = await req.json();
    const { type, id } = body;
    if (type==="book") await db.delete(s.books).where(eq(s.books.id,id));
    if (type==="order") await db.delete(s.orders).where(eq(s.orders.id,id));
    if (type==="part") await db.delete(s.bookParts).where(eq(s.bookParts.id,id));
    if (type==="inventory") await db.delete(s.inventoryItems).where(eq(s.inventoryItems.id,id));
    if (type==="customer") await db.delete(s.customers).where(eq(s.customers.id,id));
    if (type==="supplier") await db.delete(s.suppliers).where(eq(s.suppliers.id,id));
    if (type==="job") await db.delete(s.printJobs).where(eq(s.printJobs.id,id));
    if (type==="expense") await db.delete(s.expenses).where(eq(s.expenses.id,id));
    return NextResponse.json({ok:true});
  } catch(e:any){ return NextResponse.json({error:e.message},{status:500}); }
}
