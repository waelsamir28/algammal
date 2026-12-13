import { pgTable, serial, text, integer, numeric, boolean, timestamp, jsonb, index } from "drizzle-orm/pg-core";

export const stages = pgTable("stages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});
export const grades = pgTable("grades", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  stageId: integer("stage_id").references(() => stages.id),
});
export const subjects = pgTable("subjects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});
export const teachers = pgTable("teachers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  subjectId: integer("subject_id").references(() => subjects.id),
  phone: text("phone"),
});
export const books = pgTable("books", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  stageId: integer("stage_id").references(() => stages.id),
  gradeId: integer("grade_id").references(() => grades.id),
  subjectId: integer("subject_id").references(() => subjects.id),
  teacherId: integer("teacher_id").references(() => teachers.id),
  author: text("author"),
  description: text("description"),
  coverColor: text("cover_color").default("#1e40af"),
  coverEmoji: text("cover_emoji").default("📚"),
  totalPages: integer("total_pages").default(0),
  status: text("status").default("نشط"),
  notes: text("notes"),
  favorite: boolean("favorite").default(false),
  usageCount: integer("usage_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => [index("books_title_idx").on(t.title)]);
export const bookParts = pgTable("book_parts", {
  id: serial("id").primaryKey(),
  bookId: integer("book_id").notNull().references(() => books.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  startPage: integer("start_page").notNull(),
  endPage: integer("end_page").notNull(),
  pages: integer("pages").notNull(),
  fileName: text("file_name"),
  sortOrder: integer("sort_order").default(0),
  version: integer("version").default(1),
});
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  balance: numeric("balance").default("0"),
  totalPurchases: numeric("total_purchases").default("0"),
  totalPaid: numeric("total_paid").default("0"),
});
export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  items: text("items"),
  balance: numeric("balance").default("0"),
});
export const inventoryItems = pgTable("inventory_items", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").default("ورق"),
  unit: text("unit").default("فرخ"),
  purchasePrice: numeric("purchase_price").default("0"),
  salePrice: numeric("sale_price").default("0"),
  quantity: numeric("quantity").default("0"),
  reorderLevel: numeric("reorder_level").default("10"),
  supplierId: integer("supplier_id").references(() => suppliers.id),
  notes: text("notes"),
});
export const inventoryMovements = pgTable("inventory_movements", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").notNull().references(() => inventoryItems.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  quantity: numeric("quantity").notNull(),
  price: numeric("price").default("0"),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow(),
});
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  number: text("number").notNull().unique(),
  customerId: integer("customer_id").references(() => customers.id),
  customerName: text("customer_name").default("عميل نقدي"),
  phone: text("phone"),
  status: text("status").default("جديد"),
  totalPages: integer("total_pages").default(0),
  totalSheets: integer("total_sheets").default(0),
  subtotal: numeric("subtotal").default("0"),
  discount: numeric("discount").default("0"),
  total: numeric("total").default("0"),
  paid: numeric("paid").default("0"),
  remaining: numeric("remaining").default("0"),
  deliveryDate: text("delivery_date"),
  notes: text("notes"),
  pricingSnapshot: jsonb("pricing_snapshot"),
  createdAt: timestamp("created_at").defaultNow(),
});
export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  partId: integer("part_id"),
  bookTitle: text("book_title"),
  partTitle: text("part_title"),
  pages: integer("pages").default(0),
  quantity: integer("quantity").default(1),
  printType: text("print_type").default("أبيض وأسود"),
  sides: text("sides").default("وجه واحد"),
  binding: text("binding").default("بدون"),
  unitPrice: numeric("unit_price").default("0"),
  total: numeric("total").default("0"),
});
export const printJobs = pgTable("print_jobs", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id),
  title: text("title").notNull(),
  printer: text("printer").default("HP LaserJet Pro"),
  pages: integer("pages").default(0),
  copies: integer("copies").default(1),
  colorMode: text("color_mode").default("أبيض وأسود"),
  sides: text("sides").default("وجه واحد"),
  paperSize: text("paper_size").default("A4"),
  status: text("status").default("Prepared"),
  createdAt: timestamp("created_at").defaultNow(),
});
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  amount: numeric("amount").notNull(),
  method: text("method").default("نقدي"),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow(),
});
export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").default("تشغيلية"),
  amount: numeric("amount").notNull(),
  type: text("type").default("مصروف"),
  date: text("date"),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow(),
});
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
export const activityLogs = pgTable("activity_logs", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow(),
});
export const backups = pgTable("backups", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  size: text("size").default("0 KB"),
  type: text("type").default("يدوي"),
  createdAt: timestamp("created_at").defaultNow(),
});
