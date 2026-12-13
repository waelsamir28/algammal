import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as path from "path";
import * as fs from "fs";
import * as os from "os";
import { pathToFileURL } from "url";
import * as schema from "./schema";

// ---------------------------------------------------------------------------
// Embedded SQLite database (libsql) — no external server needed.
// When running as a packaged exe (pkg), the DB file lives next to the exe in
// a "data" folder so it survives updates. In dev it lives in ./data.
// ---------------------------------------------------------------------------

function resolveDbPath(): string {
  // Detect a packaged exe: pkg sets `process.pkg`, and in any case the running
  // binary is no longer called "node".
  const execBase = path.basename(process.execPath).toLowerCase();
  const isPkg =
    (process as unknown as { pkg?: unknown }).pkg != null ||
    (execBase !== "node" && execBase !== "node.exe");
  const candidates = isPkg
    ? [path.dirname(process.execPath), process.cwd(), os.tmpdir()]
    : [process.cwd(), os.tmpdir()];
  for (const base of candidates) {
    try {
      const dir = path.join(base, "data");
      fs.mkdirSync(dir, { recursive: true });
      return path.join(dir, "app.db");
    } catch {
      // try next candidate
    }
  }
  return path.join(os.tmpdir(), "algammal-app.db");
}

const dbPath = resolveDbPath();

const client = createClient({ url: pathToFileURL(dbPath).href });

export const db = drizzle(client, { schema });

// ---------------------------------------------------------------------------
// Create tables on first run (idempotent — safe to run every startup).
// ---------------------------------------------------------------------------

const DDL = [
  `CREATE TABLE IF NOT EXISTS stages (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, name text NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS stages_name_unique ON stages (name)`,
  `CREATE TABLE IF NOT EXISTS grades (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, name text NOT NULL, stage_id integer, FOREIGN KEY (stage_id) REFERENCES stages(id) ON UPDATE no action ON DELETE no action)`,
  `CREATE TABLE IF NOT EXISTS subjects (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, name text NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS subjects_name_unique ON subjects (name)`,
  `CREATE TABLE IF NOT EXISTS teachers (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, name text NOT NULL, subject_id integer, phone text, FOREIGN KEY (subject_id) REFERENCES subjects(id) ON UPDATE no action ON DELETE no action)`,
  `CREATE TABLE IF NOT EXISTS books (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, title text NOT NULL, stage_id integer, grade_id integer, subject_id integer, teacher_id integer, author text, description text, cover_color text DEFAULT '#1e40af', cover_emoji text DEFAULT '📚', total_pages integer DEFAULT 0, status text DEFAULT 'نشط', notes text, favorite integer DEFAULT 0, usage_count integer DEFAULT 0, created_at text DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (stage_id) REFERENCES stages(id) ON UPDATE no action ON DELETE no action, FOREIGN KEY (grade_id) REFERENCES grades(id) ON UPDATE no action ON DELETE no action, FOREIGN KEY (subject_id) REFERENCES subjects(id) ON UPDATE no action ON DELETE no action, FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON UPDATE no action ON DELETE no action)`,
  `CREATE INDEX IF NOT EXISTS books_title_idx ON books (title)`,
  `CREATE TABLE IF NOT EXISTS book_parts (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, book_id integer NOT NULL, title text NOT NULL, start_page integer NOT NULL, end_page integer NOT NULL, pages integer NOT NULL, file_name text, sort_order integer DEFAULT 0, version integer DEFAULT 1, FOREIGN KEY (book_id) REFERENCES books(id) ON UPDATE no action ON DELETE cascade)`,
  `CREATE TABLE IF NOT EXISTS customers (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, name text NOT NULL, phone text, address text, balance text DEFAULT '0', total_purchases text DEFAULT '0', total_paid text DEFAULT '0')`,
  `CREATE TABLE IF NOT EXISTS suppliers (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, name text NOT NULL, phone text, address text, items text, balance text DEFAULT '0')`,
  `CREATE TABLE IF NOT EXISTS inventory_items (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, code text NOT NULL, name text NOT NULL, category text DEFAULT 'ورق', unit text DEFAULT 'فرخ', purchase_price text DEFAULT '0', sale_price text DEFAULT '0', quantity text DEFAULT '0', reorder_level text DEFAULT '10', supplier_id integer, notes text, FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON UPDATE no action ON DELETE no action)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS inventory_items_code_unique ON inventory_items (code)`,
  `CREATE TABLE IF NOT EXISTS inventory_movements (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, item_id integer NOT NULL, type text NOT NULL, quantity text NOT NULL, price text DEFAULT '0', note text, created_at text DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON UPDATE no action ON DELETE cascade)`,
  `CREATE TABLE IF NOT EXISTS orders (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, number text NOT NULL, customer_id integer, customer_name text DEFAULT 'عميل نقدي', phone text, status text DEFAULT 'جديد', total_pages integer DEFAULT 0, total_sheets integer DEFAULT 0, subtotal text DEFAULT '0', discount text DEFAULT '0', total text DEFAULT '0', paid text DEFAULT '0', remaining text DEFAULT '0', delivery_date text, notes text, pricing_snapshot text, created_at text DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (customer_id) REFERENCES customers(id) ON UPDATE no action ON DELETE no action)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_number_unique ON orders (number)`,
  `CREATE TABLE IF NOT EXISTS order_items (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, order_id integer NOT NULL, part_id integer, book_title text, part_title text, pages integer DEFAULT 0, quantity integer DEFAULT 1, print_type text DEFAULT 'أبيض وأسود', sides text DEFAULT 'وجه واحد', binding text DEFAULT 'بدون', unit_price text DEFAULT '0', total text DEFAULT '0', FOREIGN KEY (order_id) REFERENCES orders(id) ON UPDATE no action ON DELETE cascade)`,
  `CREATE TABLE IF NOT EXISTS print_jobs (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, order_id integer, title text NOT NULL, printer text DEFAULT 'HP LaserJet Pro', pages integer DEFAULT 0, copies integer DEFAULT 1, color_mode text DEFAULT 'أبيض وأسود', sides text DEFAULT 'وجه واحد', paper_size text DEFAULT 'A4', status text DEFAULT 'Prepared', created_at text DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (order_id) REFERENCES orders(id) ON UPDATE no action ON DELETE no action)`,
  `CREATE TABLE IF NOT EXISTS payments (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, order_id integer NOT NULL, amount text NOT NULL, method text DEFAULT 'نقدي', note text, created_at text DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (order_id) REFERENCES orders(id) ON UPDATE no action ON DELETE cascade)`,
  `CREATE TABLE IF NOT EXISTS expenses (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, title text NOT NULL, category text DEFAULT 'تشغيلية', amount text NOT NULL, type text DEFAULT 'مصروف', date text, note text, created_at text DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY NOT NULL, value text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS activity_logs (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, action text NOT NULL, details text, created_at text DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS backups (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, name text NOT NULL, size text DEFAULT '0 KB', type text DEFAULT 'يدوي', created_at text DEFAULT CURRENT_TIMESTAMP)`,
];

async function initDb(): Promise<void> {
  await client.execute("PRAGMA foreign_keys = ON");
  await client.execute("PRAGMA journal_mode = WAL");
  for (const stmt of DDL) {
    await client.execute(stmt);
  }
}

// Await this in every route handler before querying so the schema is
// guaranteed to exist even on the very first request.
export const dbReady: Promise<void> = initDb();
