import { useEffect, useMemo, useRef, useState } from "react";
import { CARS, BRANDS, PORTS, T, RATE_DZD_PER_USD, CAR_TYPE, WILAYAS } from "./data.js";

const LANGS = [
  { id: "fr", label: "Français", short: "FR" },
  { id: "ar", label: "العربية", short: "ع" },
  { id: "en", label: "English", short: "EN" },
];

function fmt(n, locale, cur) {
  try { return new Intl.NumberFormat(locale, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n); }
  catch { return Math.round(n).toLocaleString() + " " + cur; }
}
function num(n, locale) { return new Intl.NumberFormat(locale).format(n); }
function shippingFor(sizeKey) { return { small: 1500, suv: 1950, large: 2400 }[sizeKey] || 1950; }

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem("arirang-lang") || "fr");
  const t = T[lang];
  const locale = t.locale;

  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("all");
  const [cond, setCond] = useState("all");
  const [fuel, setFuel] = useState("all");
  const [maxDZD, setMaxDZD] = useState(14000000);
  const [sort, setSort] = useState("featured");
  const [favOnly, setFavOnly] = useState(false);
  const [favs, setFavs] = useState(() => { try { return JSON.parse(localStorage.getItem("arirang-favs") || "[]"); } catch { return []; } });
  const [selected, setSelected] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // hero search (mirrors into catalogue filters)
  const [hBrand, setHBrand] = useState("all");
  const [hPort, setHPort] = useState("alger");

  // estimator
  const [estPrice, setEstPrice] = useState(24500);
  const [estSize, setEstSize] = useState("suv");
  const [estPort, setEstPort] = useState("alger");
  const [estCustomsPct, setEstCustomsPct] = useState(38);

  // contact form
  const [form, setForm] = useState({ name: "", phone: "", email: "", wilaya: "Alger", vehicle: "", message: "" });
  const [formErr, setFormErr] = useState({});
  const [sending, setSending] = useState(false);
  const [sentRef, setSentRef] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    localStorage.setItem("arirang-lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    document.title = lang === "ar" ? "ARIRANG DZ — سيارات كورية مستوردة إلى الجزائر" : lang === "en" ? "ARIRANG DZ — Korean cars imported to Algeria" : "ARIRANG DZ — Voitures coréennes importées en Algérie";
  }, [lang, t.dir]);

  useEffect(() => { localStorage.setItem("arirang-favs", JSON.stringify(favs)); }, [favs]);

  const toggleFav = (id) => setFavs((f) => f.includes(id) ? f.filter((x) => x !== id) : [...f, id]);

  const portFee = (pid) => (PORTS.find((p) => p.id === pid) || PORTS[0]).feeUSD;
  const renderedUSD = (car) => car.priceUSD + car.shippingUSD + Math.round(car.priceUSD * 0.012) + portFee("alger");
  const renderedDZD = (car) => renderedUSD(car) * RATE_DZD_PER_USD;

  const filtered = useMemo(() => {
    let list = CARS.filter((c) => {
      if (brand !== "all" && c.brand !== brand) return false;
      if (cond !== "all" && c.condition !== cond) return false;
      if (fuel !== "all" && c.fuel !== fuel) return false;
      if (favOnly && !favs.includes(c.id)) return false;
      if (renderedDZD(c) > maxDZD) return false;
      if (query) {
        const q = query.toLowerCase();
        if (!(`${c.brand} ${c.model} ${c.year}`.toLowerCase().includes(q))) return false;
      }
      return true;
    });
    if (sort === "price-asc") list = [...list].sort((a, b) => renderedUSD(a) - renderedUSD(b));
    if (sort === "price-desc") list = [...list].sort((a, b) => renderedUSD(b) - renderedUSD(a));
    if (sort === "year") list = [...list].sort((a, b) => b.year - a.year);
    if (sort === "km") list = [...list].sort((a, b) => a.mileage - b.mileage);
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, brand, cond, fuel, maxDZD, sort, favOnly, favs, lang]);

  const goCatalogue = () => {
    setBrand(hBrand);
    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
  };

  const askFor = (car) => {
    setSelected(null);
    setForm((f) => ({ ...f, vehicle: `${car.brand} ${car.model} (${car.year})` }));
    setTimeout(() => document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" }), 60);
  };

  const submitForm = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = t.form.errName;
    if (!form.phone.trim() || form.phone.replace(/\D/g, "").length < 9) errs.phone = t.form.errPhone;
    if (!form.vehicle.trim()) errs.vehicle = t.form.errVeh;
    setFormErr(errs);
    if (Object.keys(errs).length) return;
    setSending(true);
    setTimeout(() => {
      const ref = "AR-" + new Date().getFullYear() + "-" + Math.floor(1000 + Math.random() * 9000);
      const prev = JSON.parse(localStorage.getItem("arirang-inquiries") || "[]");
      localStorage.setItem("arirang-inquiries", JSON.stringify([...prev, { ...form, ref, date: new Date().toISOString() }]));
      setSentRef(ref); setSending(false);
    }, 900);
  };

  // estimator math
  const estShip = shippingFor(estSize);
  const estIns = Math.round(estPrice * 0.012);
  const estPortFee = portFee(estPort);
  const estBase = estPrice + estShip + estIns + estPortFee;
  const estCustoms = Math.round(estBase * (estCustomsPct / 100));
  const estTotal = estBase + estCustoms;

  const badgeLabel = (b) => ({ top: t.badgeTop, new: t.badgeNew, premium: t.badgePremium, family: t.badgeFamily, budget: t.badgeBudget }[b] || "");
  const fuelLabel = (f) => ({ essence: t.fuelEssence, hybride: t.fuelHybrid, diesel: t.fuelDiesel, electrique: t.fuelElectric }[f] || f);

  return (
    <div className="app">
      {/* ---------- HEADER ---------- */}
      <div className="topbar">
        <span>🇰🇷 Busan · Incheon</span><span className="dotsep">•</span><span>🇩🇿 Alger · Oran · Annaba · Béjaïa</span><span className="dotsep hide-sm">•</span><span className="hide-sm">{t.tagline}</span>
      </div>
      <header className="header">
        <a href="#top" className="logo" aria-label="ARIRANG DZ">
          <span className="logo-mark">أ</span>
          <span className="logo-text">ARIRANG<small>DZ · AUTO IMPORT</small></span>
        </a>
        <nav className={`mainnav ${menuOpen ? "open" : ""}`}>
          <a href="#catalogue" onClick={() => setMenuOpen(false)}>{t.nav.catalogue}</a>
          <a href="#process" onClick={() => setMenuOpen(false)}>{t.nav.process}</a>
          <a href="#services" onClick={() => setMenuOpen(false)}>{t.nav.services}</a>
          <a href="#estimator" onClick={() => setMenuOpen(false)}>{t.nav.estimator}</a>
          <a href="#ports" onClick={() => setMenuOpen(false)}>{t.nav.ports}</a>
          <a href="#faq" onClick={() => setMenuOpen(false)}>{t.nav.faq}</a>
        </nav>
        <div className="header-actions">
          <div className="lang-switch" role="group" aria-label="Language">
            {LANGS.map((l) => (
              <button key={l.id} className={lang === l.id ? "active" : ""} onClick={() => setLang(l.id)} aria-pressed={lang === l.id}>{l.short}</button>
            ))}
          </div>
          <button className="icon-btn" title={t.favs} onClick={() => { setFavOnly(!favOnly); document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" }); }}>
            ♥<span className="fav-count">{favs.length}</span>
          </button>
          <a className="btn btn-red header-cta" href="#contact">{t.ctaQuote}</a>
          <button className="burger" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">☰</button>
        </div>
      </header>

      {/* ---------- HERO ---------- */}
      <section className="hero" id="top">
        <div className="hero-bg"><img src="images/hero-suv.jpg" alt="" /></div>
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="hero-badges">{t.heroBadges.map((b, i) => <span key={i} className="pill">✓ {b}</span>)}</div>
            <h1>{t.heroTitle} <span className="accent">{t.heroTitle2}</span></h1>
            <p className="hero-sub">{t.heroSub}</p>
            <div className="hero-stats">
              <div><strong>1 200+</strong><span>{t.statCars}</span></div>
              <div><strong>650+</strong><span>{t.statClients}</span></div>
              <div><strong>36</strong><span>{t.statDays}</span></div>
              <div><strong>4</strong><span>{t.statPorts}</span></div>
            </div>
          </div>
          <div className="hero-search card">
            <h3>🔎 {t.heroSearchTitle}</h3>
            <label>{t.fBrand}
              <select value={hBrand} onChange={(e) => setHBrand(e.target.value)}>
                <option value="all">{t.all}</option>
                {BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>
            <label>{t.fPort}
              <select value={hPort} onChange={(e) => setHPort(e.target.value)}>
                {PORTS.map((p) => <option key={p.id} value={p.id}>{t.portData[p.id][0]}</option>)}
              </select>
            </label>
            <label>{t.fBudget}
              <select defaultValue="14000000" onChange={(e) => setMaxDZD(Number(e.target.value))}>
                <option value="4000000">≤ 4 000 000 {lang === "ar" ? "دج" : "DA"}</option>
                <option value="7000000">≤ 7 000 000 {lang === "ar" ? "دج" : "DA"}</option>
                <option value="10000000">≤ 10 000 000 {lang === "ar" ? "دج" : "DA"}</option>
                <option value="14000000">{t.all} (≤ 14M DA)</option>
              </select>
            </label>
            <button className="btn btn-red btn-block" onClick={goCatalogue}>{t.searchBtn} →</button>
            <p className="mini-note">Hyundai · Kia · Genesis · KGM — 🇰🇷 → 🇩🇿</p>
          </div>
        </div>
        <div className="route-strip" dir="ltr">
          <span>SEOUL / BUSAN</span><span className="route-line"></span><span className="ship">🚢</span><span className="route-line"></span><span>ALGER · ORAN · ANNABA · BÉJAÏA</span>
        </div>
      </section>

      {/* ---------- BRANDS ---------- */}
      <section className="section brands-sec">
        <h2>{t.brandsTitle}</h2><p className="section-sub">{t.brandsSub}</p>
        <div className="brand-grid">
          {BRANDS.map((b) => {
            const count = CARS.filter((c) => c.brand === b).length;
            return (
              <button key={b} className={`brand-chip ${brand === b ? "active" : ""}`} onClick={() => { setBrand(brand === b ? "all" : b); document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" }); }}>
                <strong>{b}</strong><span>{count} {t.results}</span>
              </button>
            );
          })}
          <button className="brand-chip" onClick={() => { setBrand("all"); setCond("new"); document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" }); }}>
            <strong>✨ {t.fNew}</strong><span>{CARS.filter(c=>c.condition==="new").length} {t.results}</span>
          </button>
        </div>
      </section>

      {/* ---------- TRUST ---------- */}
      <section className="section trust-sec">
        <h2>{t.trustTitle}</h2><p className="section-sub">{t.trustSub}</p>
        <div className="grid-4">
          {t.trust.map(([h, p], i) => (
            <article className="info-card" key={i}><div className="info-icon">{["🛡️","💰","🏛️","🔒"][i]}</div><h3>{h}</h3><p>{p}</p></article>
          ))}
        </div>
      </section>

      {/* ---------- CATALOGUE ---------- */}
      <section className="section" id="catalogue">
        <h2>{t.catTitle}</h2><p className="section-sub">{t.catSub}</p>

        <div className="filters card">
          <div className="filters-head"><strong>⚙️ {t.filters}</strong><span className="chip-count">{filtered.length} {t.results}</span></div>
          <div className="filters-grid">
            <input className="input" placeholder={t.searchPh} value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="input" value={brand} onChange={(e) => setBrand(e.target.value)}>
              <option value="all">{t.fBrand} : {t.all}</option>
              {BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <select className="input" value={cond} onChange={(e) => setCond(e.target.value)}>
              <option value="all">{t.condAll}</option><option value="new">{t.condNew}</option><option value="recent">{t.condRecent}</option>
            </select>
            <select className="input" value={fuel} onChange={(e) => setFuel(e.target.value)}>
              <option value="all">{t.fuel} : {t.all}</option>
              <option value="essence">{t.fuelEssence}</option><option value="hybride">{t.fuelHybrid}</option><option value="diesel">{t.fuelDiesel}</option><option value="electrique">{t.fuelElectric}</option>
            </select>
            <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="featured">{t.sort}</option>
              <option value="price-asc">{t.sortPriceAsc}</option>
              <option value="price-desc">{t.sortPriceDesc}</option>
              <option value="year">{t.sortYear}</option>
              <option value="km">{t.sortKm}</option>
            </select>
          </div>
          <div className="filters-row2">
            <label className="range-label">
              {t.fBudget} : <strong>{fmt(maxDZD, locale, lang === "ar" ? "DZD" : "DZD")}</strong>
              <input type="range" min={3500000} max={20000000} step={250000} value={maxDZD} onChange={(e) => setMaxDZD(Number(e.target.value))} />
            </label>
            <label className="check-label"><input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} /> ♥ {t.favOnly}</label>
            <button className="btn btn-ghost" onClick={() => { setQuery(""); setBrand("all"); setCond("all"); setFuel("all"); setMaxDZD(20000000); setFavOnly(false); setSort("featured"); }}>{t.reset}</button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty card">
            <div className="empty-icon">🚗</div><h3>{t.noResult}</h3><p>{t.noResultSub}</p>
            <a className="btn btn-red" href="#contact">{t.requestBtn}</a>
          </div>
        ) : (
          <div className="cars-grid">
            {filtered.map((car) => (
              <article className="car-card" key={car.id}>
                <div className="car-img" onClick={() => setSelected(car)}>
                  <img src={car.img} alt={`${car.brand} ${car.model}`} loading="lazy" />
                  {car.badge && <span className="car-badge">{badgeLabel(car.badge)}</span>}
                  <span className={`cond-tag ${car.condition}`}>{car.condition === "new" ? t.fNew : t.fRecent}</span>
                </div>
                <button className={`fav-btn ${favs.includes(car.id) ? "on" : ""}`} onClick={() => toggleFav(car.id)} aria-label={t.addFav}>{favs.includes(car.id) ? "♥" : "♡"}</button>
                <div className="car-body">
                  <div className="car-title-row">
                    <h3>{car.brand} {car.model}</h3>
                  </div>
                  <p className="car-note">{car.note[lang]}</p>
                  <div className="specs">
                    <span>📅 {car.year}</span>
                    <span>🧭 {car.mileage === 0 ? t.fNew : num(car.mileage, locale) + " " + t.km}</span>
                    <span>⛽ {fuelLabel(car.fuel)}</span>
                    <span>⚙️ {car.trans === "auto" ? t.auto : t.manual}</span>
                    <span>👥 {car.seats} {t.seats}</span>
                    <span>🏷️ {t.typeMap[CAR_TYPE[car.id]]}</span>
                  </div>
                  <div className="car-price">
                    <div><small>{t.renderedPort}</small><strong>{fmt(renderedDZD(car), locale, "DZD")}</strong></div>
                    <div className="fob"><small>{t.fob}</small><span>{fmt(car.priceUSD, locale, "USD")}</span></div>
                  </div>
                  <button className="btn btn-dark btn-block" onClick={() => setSelected(car)}>{t.details}</button>
                </div>
              </article>
            ))}
          </div>
        )}
        <p className="photo-note">📸 {lang === "ar" ? "الصور توضيحية؛ صور وفيديو السيارة الحقيقية تُرسل مع تقرير الفحص." : lang === "en" ? "Photos are illustrative; photos & video of the actual car are sent with the inspection report." : "Photos illustratives ; les photos et la vidéo du véhicule réel sont envoyées avec le rapport d’inspection."}</p>
      </section>

      {/* ---------- PROCESS ---------- */}
      <section className="section tinted" id="process">
        <h2>{t.processTitle}</h2><p className="section-sub">{t.processSub}</p>
        <div className="steps">
          {t.steps.map(([h, p], i) => (
            <article className="step-card" key={i}>
              <div className="step-num">{i + 1}</div>
              <div className="step-icon">{["🤝","🔍","📄","🚢","🏛️","🔑"][i]}</div>
              <h3>{h}</h3><p>{p}</p>
            </article>
          ))}
        </div>
        <div className="port-banner">
          <img src="images/port-busan.jpg" alt="Port de Busan" loading="lazy" />
          <div className="port-banner-text">
            <strong>🇰🇷 Busan / Incheon → 🇩🇿 Alger · Oran · Annaba · Béjaïa</strong>
            <span>{lang === "ar" ? "حاوية أو Ro-Ro، مع بوليصة شحن وتتبع حتى الإفراج في الميناء الجزائري." : lang === "en" ? "Container or Ro-Ro, with bill of lading and tracking until release at the Algerian port." : "Conteneur ou Ro-Ro, avec connaissement et suivi jusqu’à la mainlevée au port algérien."}</span>
          </div>
        </div>
      </section>

      {/* ---------- SERVICES ---------- */}
      <section className="section" id="services">
        <h2>{t.servicesTitle}</h2><p className="section-sub">{t.servicesSub}</p>
        <div className="grid-3">
          {t.services.map(([h, p], i) => (
            <article className="info-card" key={i}><div className="info-icon">{["🎯","📋","📑","🚢","⚖️","🔧"][i]}</div><h3>{h}</h3><p>{p}</p></article>
          ))}
        </div>
      </section>

      {/* ---------- ESTIMATOR ---------- */}
      <section className="section tinted" id="estimator">
        <h2>{t.estTitle}</h2><p className="section-sub">{t.estSub}</p>
        <div className="estimator card">
          <div className="est-controls">
            <label>{t.estVehicle} : <strong>{fmt(estPrice, locale, "USD")}</strong><br />
              <input type="range" min={8000} max={65000} step={500} value={estPrice} onChange={(e) => setEstPrice(Number(e.target.value))} />
            </label>
            <label>{t.estShippingBy}
              <select className="input" value={estSize} onChange={(e) => setEstSize(e.target.value)}>
                <option value="small">{t.sizeSmall} — {fmt(1500, locale, "USD")}</option>
                <option value="suv">{t.sizeSuv} — {fmt(1950, locale, "USD")}</option>
                <option value="large">{t.sizeLarge} — {fmt(2400, locale, "USD")}</option>
              </select>
            </label>
            <label>{t.estPort}
              <select className="input" value={estPort} onChange={(e) => setEstPort(e.target.value)}>
                {PORTS.map((p) => <option key={p.id} value={p.id}>{t.portData[p.id][0]}</option>)}
              </select>
            </label>
            <label>{t.estCustoms} : <strong>{estCustomsPct} %</strong>
              <input type="range" min={0} max={60} step={1} value={estCustomsPct} onChange={(e) => setEstCustomsPct(Number(e.target.value))} />
            </label>
            <div className="est-presets">
              {CARS.slice(0, 5).map((c) => (
                <button key={c.id} className="preset-chip" onClick={() => { setEstPrice(c.priceUSD); setEstSize(CAR_TYPE[c.id] === "citadine" ? "small" : ["familial","premium"].includes(CAR_TYPE[c.id]) ? "large" : "suv"); }}>{c.brand} {c.model.split(" ")[0]}</button>
              ))}
            </div>
          </div>
          <div className="est-result">
            <div className="bar-row"><span>{t.pbVehicle}</span><strong>{fmt(estPrice, locale, "USD")}</strong></div>
            <div className="bar-row"><span>{t.pbShipping}</span><strong>{fmt(estShip, locale, "USD")}</strong></div>
            <div className="bar-row"><span>{t.pbInsurance}</span><strong>{fmt(estIns, locale, "USD")}</strong></div>
            <div className="bar-row"><span>{t.pbPort}</span><strong>{fmt(estPortFee, locale, "USD")}</strong></div>
            <div className="bar-row"><span>{t.estCustoms}</span><strong>{fmt(estCustoms, locale, "USD")}</strong></div>
            <div className="est-total">
              <small>{t.estTotal}</small>
              <strong>{fmt(estTotal * RATE_DZD_PER_USD, locale, "DZD")}</strong>
              <span>{t.estDzd} · {fmt(estTotal, locale, "USD")}</span>
            </div>
            <a className="btn btn-red btn-block" href="#contact" onClick={() => setForm((f) => ({ ...f, message: `${t.estVehicle}: ${fmt(estPrice, locale, "USD")} — ${t.estPort}: ${t.portData[estPort][0]} — ${t.estTotal}: ${fmt(estTotal * RATE_DZD_PER_USD, locale, "DZD")}` }))}>{t.estCta}</a>
            <p className="mini-note">{t.estNote}</p>
          </div>
        </div>
      </section>

      {/* ---------- PORTS ---------- */}
      <section className="section" id="ports">
        <h2>{t.portsTitle}</h2><p className="section-sub">{t.portsSub}</p>
        <div className="grid-4">
          {PORTS.map((p, i) => (
            <article className={`port-card ${estPort === p.id ? "active" : ""}`} key={p.id} onClick={() => setEstPort(p.id)}>
              <div className="port-icon">{["🏙️","🌊","🏰","⛰️"][i]}</div>
              <h3>{t.portData[p.id][0]}</h3><p>{t.portData[p.id][1]}</p>
              <span className="port-tag">🚢 Busan → {t.portData[p.id][0].replace(/^(Port d’|Port of |ميناء |Port |Port de )/,"")} · {fmt(p.feeUSD, locale, "USD")}</span>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- TESTIMONIALS ---------- */}
      <section className="section tinted">
        <h2>{t.testimonialsTitle}</h2>
        <div className="grid-3">
          {t.testimonials.map(([who, txt], i) => (
            <figure className="testi card" key={i}><div className="stars">★★★★★</div><blockquote>« {txt} »</blockquote><figcaption>{who}</figcaption></figure>
          ))}
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="section" id="faq">
        <h2>{t.faqTitle}</h2>
        <div className="faq-list">
          {t.faqs.map(([q, a], i) => (
            <div className={`faq-item card ${openFaq === i ? "open" : ""}`} key={i}>
              <button className="faq-q" onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>{q}<span>{openFaq === i ? "−" : "+"}</span></button>
              {openFaq === i && <p className="faq-a">{a}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* ---------- CONTACT ---------- */}
      <section className="section contact-sec" id="contact">
        <div className="contact-grid">
          <div className="contact-info">
            <h2>{t.contactTitle}</h2><p>{t.contactSub}</p>
            <ul className="contact-list">
              <li>📞 <span dir="ltr">+213 (0) 555 00 00 00</span></li>
              <li>💬 <span dir="ltr">+82 (0) 10 0000 0000</span> — Busan</li>
              <li>✉️ contact@arirang-dz.com</li>
              <li>📍 Alger, Algérie · Busan, Corée du Sud</li>
              <li>🕘 {t.footerHours}</li>
            </ul>
            <a className="btn btn-whatsapp" href="https://wa.me/213555000000" target="_blank" rel="noreferrer">💬 {t.whatsapp}</a>
          </div>

          {sentRef ? (
            <div className="card success-card">
              <div className="success-icon">✅</div>
              <h3>{t.form.successT}</h3>
              <p>{t.form.success} <strong>{sentRef}</strong></p>
              <p>{t.form.successSub}</p>
              <button className="btn btn-dark" onClick={() => { setSentRef(null); setForm({ name: "", phone: "", email: "", wilaya: "Alger", vehicle: "", message: "" }); }}>{t.form.again}</button>
            </div>
          ) : (
            <form className="card contact-form" onSubmit={submitForm} noValidate>
              <label>{t.form.name} *
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex : Mohamed Benali" />
                {formErr.name && <small className="err">{formErr.name}</small>}
              </label>
              <div className="two-col">
                <label>{t.form.phone} *
                  <input className="input" inputMode="tel" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+213 5 50 00 00 00" />
                  {formErr.phone && <small className="err">{formErr.phone}</small>}
                </label>
                <label>{t.form.email}
                  <input className="input" type="email" dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="vous@exemple.com" />
                </label>
              </div>
              <div className="two-col">
                <label>{t.form.wilaya}
                  <select className="input" value={form.wilaya} onChange={(e) => setForm({ ...form, wilaya: e.target.value })}>
                    {WILAYAS.map((w) => <option key={w}>{w}</option>)}
                  </select>
                </label>
                <label>{t.form.vehicle} *
                  <input className="input" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })} placeholder="Hyundai Tucson 2024…" list="car-options" />
                  <datalist id="car-options">{CARS.map((c) => <option key={c.id} value={`${c.brand} ${c.model} (${c.year})`} />)}<option value="Autre modèle coréen (à sourcer)" /></datalist>
                  {formErr.vehicle && <small className="err">{formErr.vehicle}</small>}
                </label>
              </div>
              <label>{t.form.message}
                <textarea className="input" rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
              </label>
              <button className="btn btn-red btn-block" disabled={sending}>{sending ? t.form.sending : t.form.submit + " →"}</button>
            </form>
          )}
        </div>
      </section>

      {/* ---------- FOOTER ---------- */}
      <footer className="footer">
        <div className="footer-grid">
          <div>
            <div className="logo light"><span className="logo-mark">أ</span><span className="logo-text">ARIRANG<small>DZ · AUTO IMPORT</small></span></div>
            <p>{t.footerAbout}</p>
          </div>
          <div>
            <h4>{t.footerLinks}</h4>
            <a href="#catalogue">{t.nav.catalogue}</a><a href="#process">{t.nav.process}</a><a href="#services">{t.nav.services}</a><a href="#estimator">{t.nav.estimator}</a><a href="#faq">{t.nav.faq}</a>
          </div>
          <div>
            <h4>{t.footerContact}</h4>
            <p dir="ltr">+213 (0) 555 00 00 00</p>
            <p>contact@arirang-dz.com</p>
            <p>Alger · Busan</p>
            <p>{t.footerHours}</p>
          </div>
          <div>
            <h4>🇰🇷 → 🇩🇿</h4>
            <p>Busan · Incheon → Alger · Oran · Annaba · Béjaïa</p>
            <div className="lang-switch small">
              {LANGS.map((l) => <button key={l.id} className={lang === l.id ? "active" : ""} onClick={() => setLang(l.id)}>{l.short}</button>)}
            </div>
          </div>
        </div>
        <p className="disclaimer">{t.disclaimer}</p>
        <p className="rights">{t.rights}</p>
      </footer>

      {/* ---------- DETAIL MODAL ---------- */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <button className="modal-close" onClick={() => setSelected(null)} aria-label={t.close}>✕</button>
            <div className="modal-grid">
              <div className="modal-media">
                <img src={selected.img} alt={`${selected.brand} ${selected.model}`} />
                {selected.badge && <span className="car-badge">{badgeLabel(selected.badge)}</span>}
                <div className="guarantee">🛡️ {t.guarantee}</div>
              </div>
              <div className="modal-body">
                <h3>{selected.brand} {selected.model}</h3>
                <p className="car-note">{selected.note[lang]}</p>
                <div className="spec-table">
                  <div><span>{t.year}</span><strong>{selected.year}</strong></div>
                  <div><span>{t.mileage}</span><strong>{selected.mileage === 0 ? t.fNew : num(selected.mileage, locale) + " " + t.km}</strong></div>
                  <div><span>{t.engine}</span><strong>{selected.engine}</strong></div>
                  <div><span>{t.fuel}</span><strong>{fuelLabel(selected.fuel)}</strong></div>
                  <div><span>{t.trans}</span><strong>{selected.trans === "auto" ? t.auto : t.manual}</strong></div>
                  <div><span>{t.color}</span><strong>{t.colorMap[selected.color]}</strong></div>
                  <div><span>{t.seats}</span><strong>{selected.seats}</strong></div>
                  <div><span>{t.condition}</span><strong>{selected.condition === "new" ? t.fNew : t.fRecent}</strong></div>
                </div>
                <h4>{t.priceBreak}</h4>
                <div className="breakdown">
                  <div><span>{t.pbVehicle}</span><strong>{fmt(selected.priceUSD, locale, "USD")}</strong></div>
                  <div><span>{t.pbShipping}</span><strong>{fmt(selected.shippingUSD, locale, "USD")}</strong></div>
                  <div><span>{t.pbInsurance}</span><strong>{fmt(Math.round(selected.priceUSD * 0.012), locale, "USD")}</strong></div>
                  <div><span>{t.pbPort}</span><strong>{fmt(portFee("alger"), locale, "USD")}</strong></div>
                  <div className="total"><span>{t.pbTotal}</span><strong>{fmt(renderedDZD(selected), locale, "DZD")}</strong></div>
                </div>
                <p className="mini-note">{t.pbNote}</p>
                <div className="modal-actions">
                  <button className="btn btn-red" onClick={() => askFor(selected)}>{t.askThis} →</button>
                  <button className="btn btn-ghost" onClick={() => toggleFav(selected.id)}>{favs.includes(selected.id) ? "♥ " + t.removeFav : "♡ " + t.addFav}</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <a className="float-wa" href="https://wa.me/213555000000" target="_blank" rel="noreferrer" aria-label={t.whatsapp}>💬</a>
    </div>
  );
}
