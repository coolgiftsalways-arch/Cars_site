// "Get offers & new arrivals first": the footer signup box and its admin list.
import Subscriber from "../models/Subscriber.js";
import { badRequest, notFound, paginated } from "../utils/apiResponse.js";
import { email, escapeRegex, isObjectId, line, pageParams } from "../utils/validate.js";

const toJson = (row) => ({ id: row._id.toString(), email: row.email, page: row.page || "", createdAt: row.createdAt });

// POST /api/newsletter (public) { email, page }
// Signing up twice is fine: the answer is the same, so nobody can test which emails are on the list.
export async function subscribe(req, res) {
  const body = req.body || {};
  // Hidden "website" field: people never see it, form-filling bots do.
  if (line(body.website, 200)) return res.json({ ok: true });

  const address = email(body.email);
  if (!address) throw badRequest("Please enter a valid email address.");

  try {
    await Subscriber.updateOne(
      { email: address },
      { $setOnInsert: { email: address, page: line(body.page, 200) } },
      { upsert: true },
    );
  } catch (error) {
    if (error?.code !== 11000) throw error; // two signups at the same moment: already saved
  }
  res.json({ ok: true });
}

function searchFilter(query) {
  const search = line(query.search, 80);
  return search ? { email: new RegExp(escapeRegex(search), "i") } : {};
}

// GET /api/newsletter/admin?search=&page= (admin)
export async function adminListSubscribers(req, res) {
  const { page, limit, skip } = pageParams(req.query, { maxLimit: 100, defaultLimit: 50 });
  const filter = searchFilter(req.query);
  const [items, total, all] = await Promise.all([
    Subscriber.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Subscriber.countDocuments(filter),
    Subscriber.estimatedDocumentCount(),
  ]);
  res.set("Cache-Control", "no-store");
  res.json({ ...paginated(items.map(toJson), { page, limit, total }), all });
}

// A cell that a spreadsheet would read as a formula (=, +, -, @) is written as text.
const csvCell = (value) => {
  let cell = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(cell)) cell = `'${cell}`;
  return /[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
};

// GET /api/newsletter/admin/export (admin) — every subscriber as a CSV file.
export async function adminExportSubscribers(req, res) {
  const rows = await Subscriber.find(searchFilter(req.query)).sort({ createdAt: -1 }).lean();
  const lines = [
    "email,signed_up,page",
    ...rows.map((row) => [row.email, row.createdAt?.toISOString() || "", row.page || ""].map(csvCell).join(",")),
  ];
  res.set("Cache-Control", "no-store");
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Content-Disposition", `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(`${lines.join("\n")}\n`);
}

// DELETE /api/newsletter/admin/:id (admin) — e.g. when someone asks to be removed.
export async function adminDeleteSubscriber(req, res) {
  if (!isObjectId(req.params.id)) throw notFound("Subscriber not found.");
  const row = await Subscriber.findByIdAndDelete(req.params.id);
  if (!row) throw notFound("Subscriber not found.");
  res.json({ ok: true });
}
