import { db, dbReady } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await dbReady;
    await db.$client.execute("SELECT 1");
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
