import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import multer from "multer";
import jwt from "jsonwebtoken";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8000);
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/candlewing";
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
const JWT_SECRET = process.env.JWT_SECRET || "local-dev-only-change-this-secret";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "candlewing";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "candlewing";

const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 120 },
    type: { type: String, required: true, maxlength: 80 },
    description: { type: String, default: "", maxlength: 3000 },
    price: { type: Number, default: null },
    image: { type: String, required: true },
    status: { type: String, enum: ["Published", "Draft"], default: "Draft" },
    available: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const reviewSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 100 },
    text: { type: String, required: true, maxlength: 1500 },
    rating: { type: Number, required: true, min: 1, max: 5 },
  },
  { timestamps: true }
);

const settingsSchema = new mongoose.Schema({
  key: { type: String, unique: true },
  contact: {
    whatsapp: String,
    facebook: String,
    youtube: String,
    instagram: String,
  },
  revision: { type: Number, default: 1 },
});

const Product = mongoose.model("Product", productSchema);
const Review = mongoose.model("Review", reviewSchema);
const Settings = mongoose.model("Settings", settingsSchema);

const contactDefaults = {
  whatsapp: "+1 202-555-0146",
  facebook: "https://www.facebook.com/",
  youtube: "https://www.youtube.com/",
  instagram: "https://www.instagram.com/",
};

const seedProducts = [
  {
    name: "Peony in Bloom",
    price: null,
    type: "Floral candles",
    image: "/media/peony.webp",
    description: "A sculpted peach peony with softly layered petals.",
    status: "Published",
    available: true,
  },
  {
    name: "Amber Hour",
    price: null,
    type: "Jar candles",
    image: "/media/amber.webp",
    description: "A candle in warm amber glass for your favourite corner.",
    status: "Published",
    available: true,
  },
  {
    name: "The Bloom Box",
    price: null,
    type: "Gift sets",
    image: "/media/gift.webp",
    description: "A boxed arrangement of floral candles in a soft botanical palette.",
    status: "Published",
    available: true,
  },
];

function publicProduct(p) {
  return {
    id: p._id.toString(),
    name: p.name,
    type: p.type,
    description: p.description,
    price: p.price,
    image: p.image,
    status: p.status,
    available: p.available,
  };
}

function publicReview(r) {
  return {
    id: r._id.toString(),
    name: r.name,
    text: r.text,
    rating: r.rating,
  };
}

async function catalogRevision() {
  const latest = await Product.findOne().sort({ updatedAt: -1 }).select("updatedAt");
  const count = await Product.countDocuments();
  return `${count}:${latest ? latest.updatedAt.getTime() : 0}`;
}

async function reviewRevision() {
  const latest = await Review.findOne().sort({ updatedAt: -1 }).select("updatedAt");
  const count = await Review.countDocuments();
  return `${count}:${latest ? latest.updatedAt.getTime() : 0}`;
}

async function getSettings() {
  let doc = await Settings.findOne({ key: "contact" });
  if (!doc) {
    doc = await Settings.create({ key: "contact", contact: contactDefaults, revision: 1 });
  }
  return doc;
}

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Sign in to Owner Studio." });
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Sign in to Owner Studio." });
  }
}

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    cb(null, `${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) cb(null, true);
    else cb(new Error("Choose a JPEG, PNG or WebP photo."));
  },
});

const app = express();
app.use(cors({ origin: FRONTEND_ORIGIN, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/media", express.static(path.join(__dirname, "public", "media"), { maxAge: "7d" }));
app.use("/uploads", express.static(uploadDir, { maxAge: "7d" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.get("/api/catalog", async (_req, res) => {
  const products = await Product.find({ status: "Published" }).sort({ createdAt: -1 });
  const settings = await getSettings();
  res.json({ products: products.map(publicProduct), contact: settings.contact });
});

app.get("/api/reviews", async (_req, res) => {
  const reviews = await Review.find().sort({ createdAt: -1 });
  res.json({ reviews: reviews.map(({ name, text, rating }) => ({ name, text, rating })) });
});

app.post("/api/admin/login", (req, res) => {
  const { username, password } = req.body || {};
  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Check your owner ID and password." });
  }
  const token = jwt.sign({ role: "owner", username: ADMIN_USERNAME }, JWT_SECRET, { expiresIn: "8h" });
  res.json({ token, username: ADMIN_USERNAME });
});

app.get("/api/admin/me", auth, (req, res) => {
  res.json({ username: req.admin.username });
});

app.get("/api/admin", auth, async (_req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  res.json({ products: products.map(publicProduct), revision: await catalogRevision() });
});

app.post("/api/admin", auth, (req, res) => {
  upload.single("photo")(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message || "Upload failed." });
    try {
      const body = req.body || {};
      const current = await catalogRevision();
      if (body.revision && body.revision !== current) {
        return res.status(409).json({ error: "The catalog changed. Reload the catalog before saving." });
      }
      const id = body.id;
      const existing = id ? await Product.findById(id) : null;
      if (id && !existing) return res.status(404).json({ error: "Product no longer exists." });

      if (body.action === "delete") {
        if (!existing) return res.status(400).json({ error: "Choose a product to delete." });
        await existing.deleteOne();
      } else {
        const name = String(body.name || "").trim();
        const type = String(body.type || "").trim();
        const description = String(body.description || "").trim();
        const status = String(body.status || "Draft");
        const amount = String(body.price || "").trim();
        if (!name || name.length > 120) return res.status(400).json({ error: "Check the name field." });
        if (!type || type.length > 80) return res.status(400).json({ error: "Check the type field." });
        if (description.length > 3000) return res.status(400).json({ error: "Check the description field." });
        if (!["Published", "Draft"].includes(status)) return res.status(400).json({ error: "Choose a valid visibility." });
        let price = null;
        if (amount) {
          if (!/^\d+(\.\d{1,2})?$/.test(amount)) return res.status(400).json({ error: "Enter a price between ₹0.01 and ₹1,00,00,000." });
          price = Number(amount);
          if (price <= 0 || price > 10000000) return res.status(400).json({ error: "Enter a price between ₹0.01 and ₹1,00,00,000." });
        }
        let image = existing?.image;
        if (req.file) image = `/uploads/${req.file.filename}`;
        if (!image) return res.status(400).json({ error: "Choose a product photo." });
        const payload = {
          name,
          type,
          description,
          price,
          image,
          status,
          available: body.available === "on" || body.available === "true",
        };
        if (existing) Object.assign(existing, payload), await existing.save();
        else await Product.create(payload);
      }
      const products = await Product.find().sort({ createdAt: -1 });
      res.json({ products: products.map(publicProduct), revision: await catalogRevision() });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "The catalog is temporarily unavailable. Please try again." });
    }
  });
});

app.get("/api/admin/reviews", auth, async (_req, res) => {
  const reviews = await Review.find().sort({ createdAt: -1 });
  res.json({ reviews: reviews.map(publicReview), revision: await reviewRevision() });
});

app.post("/api/admin/reviews", auth, async (req, res) => {
  const body = req.body || {};
  const current = await reviewRevision();
  if (body.revision && body.revision !== current) {
    return res.status(409).json({ error: "Reviews changed. Refresh before saving." });
  }
  const id = body.id;
  const existing = id ? await Review.findById(id) : null;
  if (id && !existing) return res.status(404).json({ error: "Review no longer exists." });
  if (body.action === "delete") {
    if (!existing) return res.status(400).json({ error: "Choose a review." });
    await existing.deleteOne();
  } else {
    const name = String(body.name || "").trim();
    const text = String(body.text || "").trim();
    const rating = Number(body.rating);
    if (!name || name.length > 100 || !text || text.length > 1500 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Enter a customer name, a rating from 1 to 5, and a review." });
    }
    if (existing) Object.assign(existing, { name, text, rating }), await existing.save();
    else await Review.create({ name, text, rating });
  }
  const reviews = await Review.find().sort({ createdAt: -1 });
  res.json({ reviews: reviews.map(publicReview), revision: await reviewRevision() });
});

app.get("/api/admin/contact", auth, async (_req, res) => {
  const doc = await getSettings();
  res.json({ contact: doc.contact, revision: String(doc.revision) });
});

app.post("/api/admin/contact", auth, async (req, res) => {
  const body = req.body || {};
  const doc = await getSettings();
  if (String(body.revision) !== String(doc.revision)) {
    return res.status(409).json({ error: "Settings changed. Refresh before saving." });
  }
  const contact = {};
  for (const key of Object.keys(contactDefaults)) {
    const value = String(body[key] || "").trim();
    if (value.length > 1000) return res.status(400).json({ error: "Contact value is too long." });
    if (key === "whatsapp") {
      const digits = value.replace(/\D/g, "");
      if (!/^\+[0-9 ()-]+$/.test(value) || !/^[1-9]\d{6,14}$/.test(digits)) {
        return res.status(400).json({ error: "Enter WhatsApp with its country code." });
      }
    } else {
      let url;
      try { url = new URL(value); } catch { return res.status(400).json({ error: `Enter a valid ${key} link.` }); }
      const host = url.hostname.toLowerCase();
      if (url.protocol !== "https:" || !(host === `${key}.com` || host.endsWith(`.${key}.com`))) {
        return res.status(400).json({ error: `Enter an HTTPS ${key} profile link.` });
      }
    }
    contact[key] = value;
  }
  doc.contact = contact;
  doc.revision += 1;
  await doc.save();
  res.json({ contact: doc.contact, revision: String(doc.revision) });
});

app.use((err, _req, res, _next) => {
  res.status(500).json({ error: err.message || "Server error" });
});

async function seed() {
  if ((await Product.countDocuments()) === 0) await Product.insertMany(seedProducts);
  await getSettings();
}

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    await seed();
    app.listen(PORT, () => console.log(`API http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    console.error("Start MongoDB, then run again. See backend/.env");
    process.exit(1);
  });
