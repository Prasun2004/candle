import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, media } from "./api.js";

const icons = {
  facebook: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M14 22v-9h3l.6-3.5H14V7.4c0-1 .4-1.7 1.8-1.7h2V2.6a20 20 0 0 0-2.8-.2c-2.9 0-4.8 1.8-4.8 5V9.5H7V13h3.2v9z" />
    </svg>
  ),
  youtube: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M22 7.4a3 3 0 0 0-2-2C18.2 5 12 5 12 5s-6.2 0-8 .4a3 3 0 0 0-2 2A25 25 0 0 0 1.6 12a25 25 0 0 0 .4 4.6 3 3 0 0 0 2 2c1.8.4 8 .4 8 .4s6.2 0 8-.4a3 3 0 0 0 2-2 25 25 0 0 0 .4-4.6 25 25 0 0 0-.4-4.6Z" />
      <path fill="var(--cream)" d="m10 9 5 3-5 3z" />
    </svg>
  ),
  instagram: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4.1" />
      </g>
      <circle fill="currentColor" cx="17.5" cy="6.8" r="1.1" />
    </svg>
  ),
  whatsapp: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.6 11.7a8.7 8.7 0 0 1-13 7.6L3 20.5l1.3-4.4A8.7 8.7 0 1 1 20.6 11.7Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path fill="currentColor" d="M8.7 7c-.6-.1-1.2.5-1.4 1.3-.4 1.5 1.1 4 3 5.5 1.5 1.3 4.9 3.2 6.2 1.5.3-.4.6-1.2.4-1.5l-2.3-1.2c-.2 0-.7.8-1 .9-.5.3-3.1-1.4-3.6-2.6-.2-.4.6-.8.8-1.3L9.7 7.3c-.1-.3-.6-.3-1-.3Z" />
    </svg>
  ),
};

function priceText(p) {
  return p.price == null ? "" : `₹${p.price.toLocaleString("en-IN")}`;
}

function waLink(contact, name) {
  const text = name
    ? `Hi Candle Wing! I’d like to enquire about ${name}.`
    : "Hi Candle Wing! I’d like to know more about your candles.";
  const digits = (contact.whatsapp || "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export default function Store() {
  const [items, setItems] = useState([]);
  const [contact, setContact] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [type, setType] = useState("");
  const [dialog, setDialog] = useState(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    api("/api/catalog")
      .then((data) => {
        setItems(data.products);
        setContact(data.contact);
      })
      .catch(() => setError("Unable to load the collection. Please refresh to try again."));
    api("/api/reviews")
      .then((data) => setReviews(data.reviews))
      .catch(() => setReviewError("Reviews are temporarily unavailable."));
  }, []);

  const types = useMemo(() => ["", ...new Set(items.map((p) => p.type))], [items]);
  const visible = items.filter((p) => !type || p.type === type);

  function openProduct(p) {
    setDialog({ kind: "product", product: p });
  }

  function openSearch() {
    setQuery("");
    setDialog({ kind: "search" });
  }

  const matches = items.filter((p) => `${p.name} ${p.type}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <div className="ribbon">Botanical candles & thoughtful gifts</div>
      <header>
        <a className="brand" href="#top">Candle Wing</a>
        <nav>
          <a href="#shop">Candles</a>
          <a href="#gifting">Gifting</a>
          <a href="#reviews">Reviews</a>
          <Link to="/admin">Owner studio</Link>
        </nav>
        <div className="actions">
          <button className="icon" aria-label="Search candles" onClick={openSearch}>
            <svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.7" /><path d="m16 16 5 5" /></svg>
          </button>
        </div>
      </header>
      <main id="top">
        <section className="hero">
          <div className="copy">
            <div className="eyebrow">The botanical collection</div>
            <h1>A little luxury<br />in every glow.</h1>
            <p>Discover flower-shaped candles and gift sets for the people you love.</p>
            <a className="cta" href="#shop">Browse the collection</a>
          </div>
          <figure>
            <img src="/hero.webp" alt="Blush peony candle on cream linen in the sunlight" />
            <figcaption>The Peony Edit</figcaption>
          </figure>
        </section>
        <section className="shop" id="shop">
          <div className="eyebrow">Discover Candle Wing</div>
          <h2>Browse the collection</h2>
          <div className="filters" aria-label="Filter collection">
            {types.map((t) => (
              <button key={t || "all"} type="button" aria-pressed={t === type} onClick={() => setType(t)}>
                {t || "All candles"}
              </button>
            ))}
          </div>
          <div className="products">
            {error && <p>{error}</p>}
            {!error && visible.length === 0 && <p>New products are coming soon.</p>}
            {visible.map((p) => (
              <article key={p.id}>
                <button className="photo" aria-label={`View ${p.name}`} onClick={() => openProduct(p)}>
                  <img loading="lazy" src={media(p.image)} alt={p.name} />
                </button>
                <h3>{p.name}</h3>
                <div className="productmeta">{[priceText(p), p.available ? "" : "Sold out"].filter(Boolean).join(" · ")}</div>
                {contact && (
                  <a className="wa" href={waLink(contact, p.name)} target="_blank" rel="noopener noreferrer">
                    {icons.whatsapp} Enquire on WhatsApp
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
        {/* <section className="feature" id="gifting">
          <img src="/gift.webp" alt="A boxed selection of floral candles" />
          <div>
            <div className="eyebrow">The gifting edit</div>
            <h2>Flowers for keeps.</h2>
            <p>A box of candle blooms for birthdays, thank-yous and just-because days.</p>
            <button className="cta" onClick={() => { setType("Gift sets"); location.hash = "shop"; }}>Explore gift sets</button>
          </div>
        </section> */}
        <section id="reviews" className="story">
          <h2>Customer reviews</h2>
          <div className="reviewgrid" aria-live="polite">
            {reviewError && <p>{reviewError}</p>}
            {!reviewError && reviews.length === 0 && <p>No reviews yet.</p>}
            {reviews.map((review, i) => (
              <article key={i}>
                <div aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</div>
                <blockquote>{review.text}</blockquote>
                <strong>{review.name}</strong>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="storefoot">
        <div>
          <a className="brand" href="#top">Candle Wing</a>
          <p>Botanical candles & gifts</p>
        </div>
        <section>
          <h3>Quick links</h3>
          <a href="#shop">Browse candles</a>
          <a href="#gifting">Gifting</a>
          <a href="#reviews">Reviews</a>
        </section>
        <section>
          <h3>Find us</h3>
          <div id="social">
            {contact && ["facebook", "youtube", "instagram"].map((key) => (
              <a key={key} href={contact[key]} target="_blank" rel="noopener noreferrer" aria-label={key} title={key}>
                {icons[key]}
              </a>
            ))}
          </div>
          {/* <div>
            {contact && (
              <a className="wa" href={waLink(contact, "")} target="_blank" rel="noopener noreferrer">
                {icons.whatsapp}{contact.whatsapp}
              </a>
            )}
          </div> */}
        </section>
      </footer>
      {dialog && (
        <dialog open aria-labelledby="title" onClick={(e) => { if (e.target.tagName === "DIALOG") setDialog(null); }}>
          <div className="dialoghead">
            <h2 id="title">{dialog.kind === "search" ? "Find a candle" : dialog.product.name}</h2>
            <button className="icon close" aria-label="Close dialog" onClick={() => setDialog(null)}>×</button>
          </div>
          {dialog.kind === "product" && (
            <>
              <img className="detail" src={media(dialog.product.image)} alt={dialog.product.name} />
              <p>{dialog.product.description}</p>
              {priceText(dialog.product) && <p>{priceText(dialog.product)}</p>}
              {!dialog.product.available && <p>Sold out</p>}
              {contact && (
                <a className="wa" href={waLink(contact, dialog.product.name)} target="_blank" rel="noopener noreferrer">
                  {icons.whatsapp} Enquire on WhatsApp
                </a>
              )}
            </>
          )}
          {dialog.kind === "search" && (
            <>
              <input type="search" aria-label="Search by name or collection" placeholder="Search by name or collection" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
              <div aria-live="polite">
                {matches.length === 0 && <p>No matching candles.</p>}
                {matches.map((p) => (
                  <button key={p.id} className="result" onClick={() => openProduct(p)}>
                    {p.name}{priceText(p) ? ` · ${priceText(p)}` : ""}
                  </button>
                ))}
              </div>
            </>
          )}
        </dialog>
      )}
    </>
  );
}
