import { sqliteTable, integer, text, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const stages = sqliteTable("stages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
});
export const grades = sqliteTable("grades", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  stageId: integer("stage_id").references(() => stages.id),
});
export const subjects = sqliteTable("subjects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
});
export const teachers = sqliteTable("teachers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  subjectId: integer("subject_id").references(() => subjects.id),
  phone: text("phone"),
});
export const books = sqliteTable("books", {
  id: integer("id").primaryKey({ autoIncrement: true }),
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
  favorite: integer("favorite", { mode: "boolean" }).default(false),
  usageCount: integer("usage_count").default(0),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
}, (t) => [index("books_title_idx").on(t.title)]);
export const bookParts = sqliteTable("book_parts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  bookId: integer("book_id").notNull().references(() => books.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  startPage: integer("start_page").notNull(),
  endPage: integer("end_page").notNull(),
  pages: integer("pages").notNull(),
  fileName: text("file_name"),
  sortOrder: integer("sort_order").default(0),
  version: integer("version").default(1),
});
export const customers = sqliteTable("customers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  balance: text("balance").default("0"),
  totalPurchases: text("total_purchases").default("0"),
  totalPaid: text("total_paid").default("0"),
});
export const suppliers = sqliteTable("suppliers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  items: text("items"),
  balance: text("balance").default("0"),
});
export const inventoryItems = sqliteTable("inventory_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").default("ورق"),
  unit: text("unit").default("فرخ"),
  purchasePrice: text("purchase_price").default("0"),
  salePrice: text("sale_price").default("0"),
  quantity: text("quantity").default("0"),
  reorderLevel: text("reorder_level").default("10"),
  supplierId: integer("supplier_id").references(() => suppliers.id),
  notes: text("notes"),
});
export const inventoryMovements = sqliteTable("inventory_movements", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  itemId: integer("item_id").notNull().references(() => inventoryItems.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  quantity: text("quantity").notNull(),
  price: text("price").default("0"),
  note: text("note"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});
export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  number: text("number").notNull().unique(),
  customerId: integer("customer_id").references(() => customers.id),
  customerName: text("customer_name").default("عميل نقدي"),
  phone: text("phone"),
  status: text("status").default("جديد"),
  totalPages: integer("total_pages").default(0),
  totalSheets: integer("total_sheets").default(0),
  subtotal: text("subtotal").default("0"),
  discount: text("discount").default("0"),
  total: text("total").default("0"),
  paid: text("paid").default("0"),
  remaining: text("remaining").default("0"),
  deliveryDate: text("delivery_date"),
  notes: text("notes"),
  pricingSnapshot: text("pricing_snapshot", { mode: "json" }),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});
export const orderItems = sqliteTable("order_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  partId: integer("part_id"),
  bookTitle: text("book_title"),
  partTitle: text("part_title"),
  pages: integer("pages").default(0),
  quantity: integer("quantity").default(1),
  printType: text("print_type").default("أبيض وأسود"),
  sides: text("sides").default("وجه واحد"),
  binding: text("binding").default("بدون"),
  unitPrice: text("unit_price").default("0"),
  total: text("total").default("0"),
});
export const printJobs = sqliteTable("print_jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id").references(() => orders.id),
  title: text("title").notNull(),
  printer: text("printer").default("HP LaserJet Pro"),
  pages: integer("pages").default(0),
  copies: integer("copies").default(1),
  colorMode: text("color_mode").default("أبيض وأسود"),
  sides: text("sides").default("وجه واحد"),
  paperSize: text("paper_size").default("A4"),
  status: text("status").default("Prepared"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});
export const payments = sqliteTable("payments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  amount: text("amount").notNull(),
  method: text("method").default("نقدي"),
  note: text("note"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});
export const expenses = sqliteTable("expenses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  category: text("category").default("تشغيلية"),
  amount: text("amount").notNull(),
  type: text("type").default("مصروف"),
  date: text("date"),
  note: text("note"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
export const activityLogs = sqliteTable("activity_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  action: text("action").notNull(),
  details: text("details"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});
export const backups = sqliteTable("backups", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  size: text("size").default("0 KB"),
  type: text("type").default("يدوي"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});
