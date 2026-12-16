import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { api, getToken, media, setToken } from "./api.js";

function Shell({ children, onSignOut }) {
  return (
    <>
      <header className="studiohead">
        <Link className="brand" to="/">Candle Wing</Link>
        <span>Owner studio</span>
        <Link to="/">View storefront ↗</Link>
      </header>
      <main className="studio">
        <nav className="studionav" aria-label="Owner dashboard">
          <NavLink to="/admin" end>Products</NavLink>
          <NavLink to="/admin/reviews">Reviews</NavLink>
          <form onSubmit={(e) => { e.preventDefault(); onSignOut(); }} style={{ marginLeft: "auto" }}>
            <button className="edit">Sign out</button>
          </form>
        </nav>
        {children}
      </main>
    </>
  );
}

function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(e.target);
    try {
      const result = await api("/api/admin/login", {
        json: { username: data.get("username"), password: data.get("password") },
      });
      setToken(result.token);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="loginbox">
      <Link className="brand" to="/">Candle Wing</Link>
      <h1>Owner Studio</h1>
      <form onSubmit={onSubmit}>
        <label>Owner ID<input name="username" autoComplete="username" required defaultValue="candlewing" /></label>
        <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
        {error && <p role="alert">{error}</p>}
        <button className="cta" disabled={busy} onClick={onSubmit}>
          Sign in
        </button>
      </form>
      <p className="meta">Local default is in backend/.env — username candlewing, password candlewing.</p>
    </main>
  );
}

function Products() {
  const [catalog, setCatalog] = useState([]);
  const [revision, setRevision] = useState("");
  const [notice, setNotice] = useState("Loading catalog…");
  const [find, setFind] = useState("");
  const [filter, setFilter] = useState("All products");
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState("");
  const [contact, setContact] = useState(null);
  const [contactRevision, setContactRevision] = useState("");
  const [contactResult, setContactResult] = useState("");

  async function load() {
    const data = await api("/api/admin");
    setCatalog(data.products);
    setRevision(data.revision);
    setNotice("");
  }

  useEffect(() => {
    load().catch((e) => setNotice(e.message));
    api("/api/admin/contact")
      .then((data) => {
        setContact(data.contact);
        setContactRevision(data.revision);
      })
      .catch((e) => setContactResult(e.message));
  }, []);

  const rows = useMemo(() => {
    const q = find.toLowerCase().trim();
    return catalog.filter((p) => (filter === "All products" || p.status === filter) && `${p.name} ${p.type}`.toLowerCase().includes(q));
  }, [catalog, find, filter]);

  const collections = [...new Set(catalog.map((p) => p.type))];

  function openEditor(product) {
    setError("");
    setPreview(product?.image ? media(product.image) : "");
    setEditor(product || { name: "", price: "", type: "", description: "", status: "Draft", available: true, isNew: true });
  }

  async function persist(e, deleting) {
    e?.preventDefault();
    if (!editor || saving) return;
    const form = e?.target;
    const data = deleting ? new FormData() : new FormData(form);
    data.set("action", deleting ? "delete" : "save");
    data.set("revision", revision);
    if (!editor.isNew && editor.id) data.set("id", editor.id);
    if (!deleting) data.set("available", form.elements.available.checked ? "on" : "");
    setSaving(true);
    setError("");
    try {
      const result = await api("/api/admin", { form: data });
      setCatalog(result.products);
      setRevision(result.revision);
      setEditor(null);
      setNotice(deleting ? "Product deleted." : "Product saved.");
    } catch (err) {
      setError(err.message);
      if (err.status === 409) load().catch(() => {});
    } finally {
      setSaving(false);
    }
  }

  async function saveContact(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const json = Object.fromEntries(form.entries());
    json.revision = contactRevision;
    setContactResult("");
    try {
      const data = await api("/api/admin/contact", { json });
      setContact(data.contact);
      setContactRevision(data.revision);
      setContactResult("Contact links saved.");
    } catch (err) {
      setContactResult(err.message);
    }
  }

  return (
    <>
      <div className="top">
        <div>
          <div className="eyebrow">Shop management</div>
          <h1>Product catalog</h1>
        </div>
        <button className="cta" disabled={!revision} onClick={() => openEditor(null)}>＋ Add product</button>
      </div>
      <div className="tools">
        <input type="search" aria-label="Search products" placeholder="Search by product or collection" value={find} onChange={(e) => setFind(e.target.value)} />
        <select aria-label="Filter by visibility" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option>All products</option>
          <option>Published</option>
          <option>Draft</option>
        </select>
        <span>{rows.length} product{rows.length === 1 ? "" : "s"}</span>
      </div>
      <p id="notice" role="status">{notice}</p>
      <div className="tablewrap">
        <table>
          <thead>
            <tr><th>Product</th><th>Price</th><th>Availability</th><th>Visibility</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="prod">
                    <img src={media(p.image)} alt="" />
                    <div><b>{p.name}</b><small>{p.type}</small></div>
                  </div>
                </td>
                <td>{p.price == null ? "—" : `₹${p.price.toLocaleString("en-IN")}`}</td>
                <td>{p.available ? "In stock" : "Sold out"}</td>
                <td><span className={`chip ${p.status === "Draft" ? "draft" : ""}`}>{p.status}</span></td>
                <td><button className="edit" aria-label={`Edit ${p.name}`} onClick={() => openEditor(p)}>Edit</button></td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td colSpan={5}>{catalog.length ? "No products match your search." : "Your catalog is empty. Add your first product."}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <details className="contacts">
        <summary>Storefront contact links</summary>
        {contact && (
          <form onSubmit={saveContact}>
            <p>Set the WhatsApp number and social profiles shown to customers.</p>
            <label>WhatsApp number, including country code<input name="whatsapp" type="tel" required defaultValue={contact.whatsapp} /></label>
            <label>Facebook profile URL<input name="facebook" type="url" required defaultValue={contact.facebook} /></label>
            <label>YouTube channel URL<input name="youtube" type="url" required defaultValue={contact.youtube} /></label>
            <label>Instagram profile URL<input name="instagram" type="url" required defaultValue={contact.instagram} /></label>
            <button className="cta">Save contact links</button>
            <p role="status">{contactResult}</p>
          </form>
        )}
      </details>
      {editor && (
        <dialog open>
          <form onSubmit={(e) => persist(e, false)}>
            <div className="dialoghead">
              <h2>{editor.isNew ? "Add product" : "Edit product"}</h2>
              <button className="icon close" type="button" aria-label="Close editor" onClick={() => !saving && setEditor(null)}>×</button>
            </div>
            <div className="imagebox">
              {preview && <img alt="Product photo preview" src={preview} />}
              <label>Product photo
                <input type="file" accept="image/jpeg,image/png,image/webp" name="photo" required={!!editor.isNew} onChange={(e) => {
                  const file = e.target.files?.[0];
                  setPreview(file ? URL.createObjectURL(file) : (editor.image ? media(editor.image) : ""));
                }} />
                <small>JPEG, PNG or WebP · up to 5 MB</small>
              </label>
            </div>
            <label>Product name<input name="name" maxLength={120} required defaultValue={editor.name || ""} /></label>
            <div className="pair">
              <label>Price (₹, optional)<input name="price" type="number" step="0.01" min="0.01" max="10000000" defaultValue={editor.price ?? ""} /></label>
              <label>Collection<input name="type" list="collections" maxLength={80} required defaultValue={editor.type || ""} /></label>
            </div>
            <datalist id="collections">{collections.map((t) => <option key={t} value={t} />)}</datalist>
            <label>Description<textarea name="description" maxLength={3000} rows={3} defaultValue={editor.description || ""} /></label>
            <div className="pair">
              <label>Visibility
                <select name="status" defaultValue={editor.status || "Draft"}>
                  <option>Draft</option>
                  <option>Published</option>
                </select>
              </label>
              <label className="check"><input type="checkbox" name="available" defaultChecked={editor.available !== false} /> In stock</label>
            </div>
            <div id="error" role="alert">{error}</div>
            <div className="formactions">
              {!editor.isNew && (
                <button type="button" className="danger" disabled={saving} onClick={() => {
                  if (confirm(`Permanently delete ${editor.name} from your catalog?`)) persist(null, true);
                }}>Delete</button>
              )}
              <button className="cta" disabled={saving}>Save product</button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}

function Reviews() {
  const [data, setData] = useState({ reviews: [], revision: "" });
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const next = await api("/api/admin/reviews");
    setData(next);
    if (!next.reviews.length) setNotice("Add your first customer review to show it on the storefront.");
  }

  useEffect(() => { load().catch((e) => setNotice(e.message)); }, []);

  async function save(e, remove) {
    e?.preventDefault();
    if (busy || !editor) return;
    const form = e?.target;
    const json = remove
      ? { action: "delete", revision: data.revision, id: editor.id }
      : {
          name: form.elements.name.value,
          rating: Number(form.elements.rating.value),
          text: form.elements.text.value,
          revision: data.revision,
          ...(editor.id ? { id: editor.id } : {}),
        };
    setBusy(true);
    setError("");
    try {
      const next = await api("/api/admin/reviews", { json });
      setData(next);
      setEditor(null);
      setNotice(remove ? "Review deleted." : "Review published.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="top">
        <div>
          <div className="eyebrow">Shop management</div>
          <h1>Customer reviews</h1>
        </div>
        <button className="cta" disabled={!data.revision} onClick={() => { setError(""); setEditor({ name: "", rating: 5, text: "", isNew: true }); }}>Add review</button>
      </div>
      <p role="status">{notice}</p>
      <div className="reviewgrid">
        {data.reviews.map((review) => (
          <article key={review.id}>
            <strong>{review.name} · {review.rating}/5</strong>
            <p>{review.text}</p>
            <button className="edit" onClick={() => { setError(""); setEditor(review); }}>Edit review</button>
          </article>
        ))}
      </div>
      {editor && (
        <dialog open>
          <form onSubmit={(e) => save(e, false)}>
            <div className="dialoghead">
              <h2>{editor.isNew ? "Add review" : "Edit review"}</h2>
              <button className="icon close" aria-label="Close" type="button" onClick={() => !busy && setEditor(null)}>×</button>
            </div>
            <label>Customer display name<input name="name" maxLength={100} required defaultValue={editor.name || ""} /></label>
            <label>Rating
              <select name="rating" defaultValue={editor.rating || 5}>
                <option value="5">5 stars</option>
                <option value="4">4 stars</option>
                <option value="3">3 stars</option>
                <option value="2">2 stars</option>
                <option value="1">1 star</option>
              </select>
            </label>
            <label>Review<textarea name="text" rows={5} maxLength={1500} required defaultValue={editor.text || ""} /></label>
            <p role="alert">{error}</p>
            <div className="formactions">
              {!editor.isNew && <button className="danger" type="button" disabled={busy} onClick={() => { if (confirm("Delete this customer review?")) save(null, true); }}>Delete review</button>}
              <button className="cta" disabled={busy}>Save to storefront</button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}

export default function Admin() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      setAuthed(false);
      setReady(true);
      return;
    }
    api("/api/admin/me")
      .then(() => setAuthed(true))
      .catch(() => { setToken(""); setAuthed(false); })
      .finally(() => setReady(true));
  }, []);

  function signOut() {
    setToken("");
    setAuthed(false);
  }

  if (!ready) return <p className="studio">Loading studio…</p>;
  if (!authed) return <Login />;

  return (
    <Shell onSignOut={signOut}>
      <Routes>
        <Route index element={<Products />} />
        <Route path="reviews" element={<Reviews />} />
      </Routes>
    </Shell>
  );
}
