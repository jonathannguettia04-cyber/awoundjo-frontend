// src/pages/public/FormuleBasique.jsx
// Page dédiée à la Formule Basique (offre Awoundjô, réseau de soins existant).
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import FontLoader from "../../components/shared/FontLoader";
import Nav from "../../components/shared/Nav";
import Footer from "../../components/shared/Footer";
import WhatsAppFloat from "../../components/shared/WhatsAppFloat";
import ResponsiveStyles from "../../components/shared/ResponsiveStyles";
import VideoPitch from "../../components/shared/VideoPitch";
import { FORMULE_BASIQUE, GRILLE_BASIQUE } from "../../data/constants";

const API_BASE = import.meta.env.VITE_API_URL || "";

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || data?.message || "Erreur serveur");
  return data;
}

const METHODES = [
  { id: "orange", label: "Orange Money" },
  { id: "wave",   label: "Wave" },
  { id: "mtn",    label: "MTN MoMo" },
  { id: "moov",   label: "Moov Money" },
];

// Total de la première année = adhésion + montant (chaînes "6 000" → nombres)
const fmt = (n) => n.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ");

// Dates d'échéance : 1er versement le 5 du mois suivant, 2e le mois d'après
const MOIS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
function echeances(from = new Date()) {
  const d1 = new Date(from.getFullYear(), from.getMonth() + 1, 5);
  const d2 = new Date(from.getFullYear(), from.getMonth() + 2, 5);
  const f = (d) => `5 ${MOIS[d.getMonth()]} ${d.getFullYear()}`;
  return [f(d1), f(d2)];
}

export default function FormuleBasique() {
  const B = FORMULE_BASIQUE;
  const [nb, setNb] = useState(1);
  const G = GRILLE_BASIQUE.find((g) => g.personnes === nb) || GRILLE_BASIQUE[0];
  const TOTAL = G.total;
  const [ech1, ech2] = echeances();
  const [params] = useSearchParams();
  const retour = params.get("paiement"); // "ok" | "echec" (retour de Jeko)

  const [form, setForm] = useState({ name: "", phone: "", email: "", city: "", parrain: (params.get("ref") || "").trim() });
  const [methode, setMethode] = useState("orange");
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Atteindre #payer après le chargement (arrivée depuis l'accueil ou retour de Jeko)
  useEffect(() => {
    if (window.location.hash !== "#payer") return undefined;
    const t = setTimeout(() => document.getElementById("payer")?.scrollIntoView({ behavior: "auto", block: "start" }), 250);
    return () => clearTimeout(t);
  }, []);

  const OPTIONS = [
    { id: "tout",         label: "Tout payer maintenant",     montant: TOTAL,        note: `${fmt(G.adhesion)} F d'adhésion + ${fmt(G.solde)} F` },
    { id: "adhesion",     label: "L'adhésion seule",          montant: G.adhesion,   note: "le solde ensuite, en 2 versements" },
    { id: "solde",        label: "Le solde en une fois",      montant: G.solde,      note: `${fmt(G.solde)} F, sans l'adhésion` },
    { id: "mensualite_1", label: "1er versement",             montant: G.versement,  note: `sur 2 de ${fmt(G.versement)} F, avant le ${ech1}` },
    { id: "mensualite_2", label: "2e versement",              montant: G.versement,  note: `sur 2 de ${fmt(G.versement)} F, avant le ${ech2}` },
  ];
  const [versement, setVersement] = useState("tout");
  const choix = OPTIONS.find((o) => o.id === versement) || OPTIONS[0];
  const montantChoisi = choix.montant;

  const set = (k) => (e) => setForm((v) => ({ ...v, [k]: e.target.value }));

  async function handlePay(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim())  errs.name = "Le nom complet est requis.";
    if (form.phone.replace(/\D/g, "").length < 8) errs.phone = "Entrez un numéro de téléphone valide.";
    if (!agreed) errs.agreed = "Veuillez accepter les conditions.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setFeedback(null);
    const BASE = window.location.origin;
    try {
      const res = await apiFetch("/api/payments/jeko/init", {
        method: "POST",
        body: JSON.stringify({
          amount: montantChoisi,
          description: `Formule Basique Awoundjô ${G.label} — ${choix.label} (${montantChoisi} F)`,
          client_name: form.name.trim(),
          client_phone: form.phone.trim(),
          client_email: form.email.trim() || undefined,
          type: "basique",
          role: "FORMULE_BASIQUE_2026",
          form_data: {
            name: form.name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim() || undefined,
            city: form.city.trim() || undefined,
            formule_souhaitee: "BASIQUE",
            composition_souhaitee: nb === 1 ? "solo" : `${nb}_personnes`,
            nb_personnes: nb,
            montant_reservation: montantChoisi,
            versement,
            montant_total_formule: TOTAL,
            montant_unique: G.solde,
            montant_solde: G.solde,
            montant_versement: G.versement,
            montant_adhesion: G.adhesion,
            parrain_code: form.parrain.trim() || undefined,
          },
          jeko_method: methode,
          success_url: `${BASE}/formule-basique?paiement=ok#payer`,
          failure_url: `${BASE}/formule-basique?paiement=echec#payer`,
        }),
      });
      const redirectUrl = res?.data?.redirect_url || res?.redirect_url;
      if (redirectUrl) {
        if (typeof window.fbq === "function") {
          window.fbq("track", "InitiateCheckout", { content_name: "Formule Basique", value: montantChoisi, currency: "XOF" });
        }
        window.location.href = redirectUrl;
      } else {
        setFeedback({ type: "err", msg: "Lien de paiement indisponible. Réessayez ou contactez-nous." });
      }
    } catch (err) {
      setFeedback({ type: "err", msg: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <FontLoader />
      <Nav />
      <ResponsiveStyles />

      <div className="awj-fb">
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Figtree:wght@400;500;600;700&display=swap');
          .awj-fb { --ink:#06223F; --navy:#01417E; --cyan:#00ADF1; --paper:#F3F7FB; --line:#D8E3EE; --grey:#46607A; --gold:#D4A843; --green:#009E60;
            font-family:'Figtree',system-ui,sans-serif; color:var(--ink); background:var(--paper); line-height:1.55; -webkit-font-smoothing:antialiased; }
          .awj-fb * { box-sizing:border-box; }
          .awj-fb h1,.awj-fb h2,.awj-fb h3 { font-family:'Bricolage Grotesque','Figtree',sans-serif; margin:0; letter-spacing:-.02em; }
          .awj-fb p { margin:0; }
          .awj-fb .wrap { max-width:1000px; margin:0 auto; padding:0 24px; }
          .awj-fb a:focus-visible { outline:3px solid var(--cyan); outline-offset:3px; }

          .awj-fb .btn { display:inline-flex; align-items:center; justify-content:center; gap:10px; font-weight:700; font-size:16px; text-decoration:none; padding:15px 28px; border-radius:12px; border:2px solid transparent; transition:transform .15s; }
          .awj-fb .btn:hover { transform:translateY(-2px); }
          .awj-fb .btn-gold { background:var(--gold); color:var(--ink); }
          .awj-fb .btn-navy { background:var(--navy); color:#fff; }
          .awj-fb .btn-line { border-color:var(--navy); color:var(--navy); }
          .awj-fb .btn-line:hover { background:var(--navy); color:#fff; }

          .awj-fb .hero { background:var(--ink); color:#fff; padding:128px 0 80px; background-image:radial-gradient(800px 600px at 100% 0%, rgba(0,173,241,.35), transparent 60%); }
          .awj-fb .pill { display:inline-block; font-size:14px; font-weight:700; padding:7px 16px; border-radius:99px; background:rgba(0,173,241,.18); color:#8FD6F7; border:1px solid rgba(0,173,241,.5); margin-bottom:22px; }
          .awj-fb .hero h1 { font-size:clamp(36px,6vw,64px); line-height:1.04; font-weight:800; max-width:16ch; }
          .awj-fb .hero .sub { margin-top:22px; font-size:19px; color:#BFD3E6; max-width:52ch; }
          .awj-fb .big { display:flex; flex-wrap:wrap; gap:14px 40px; margin-top:36px; }
          .awj-fb .big div { font-family:'Bricolage Grotesque',sans-serif; font-weight:800; font-size:clamp(40px,7vw,72px); line-height:1; color:var(--gold); }
          .awj-fb .big span { display:block; font-family:'Figtree',sans-serif; font-weight:600; font-size:16px; color:#B7D3EC; margin-top:8px; }

          .awj-fb .sec { padding:80px 0; }
          .awj-fb .sec-white { background:#fff; }
          .awj-fb h2 { font-size:clamp(28px,4.2vw,40px); line-height:1.1; font-weight:800; }
          .awj-fb .lede { color:var(--grey); font-size:18px; max-width:56ch; margin-top:14px; }

          .awj-fb .offers { margin-top:40px; display:grid; grid-template-columns:1fr 1fr; gap:20px; }
          .awj-fb .offer { background:#fff; border:1px solid var(--line); border-radius:24px; padding:36px 32px; display:flex; flex-direction:column; }
          .awj-fb .offer h3 { font-size:26px; font-weight:800; }
          .awj-fb .offer .amount { font-family:'Bricolage Grotesque',sans-serif; font-weight:800; font-size:52px; line-height:1; margin:22px 0 4px; color:var(--navy); }
          .awj-fb .offer .amount small { font-size:20px; font-weight:700; margin-left:6px; }
          .awj-fb .offer .detail { color:var(--grey); }
          .awj-fb .offer dl { margin:22px 0 28px; display:grid; gap:0; border-top:1px solid var(--line); }
          .awj-fb .offer dl div { display:flex; justify-content:space-between; gap:16px; padding:12px 0; border-bottom:1px solid var(--line); font-size:16px; }
          .awj-fb .offer dt { color:var(--grey); }
          .awj-fb .offer dd { margin:0; font-weight:700; text-align:right; }
          .awj-fb .offer .btn { margin-top:auto; }
          .awj-fb .offer.alt { background:var(--ink); color:#fff; border-color:var(--ink); }
          .awj-fb .offer.alt .amount { color:var(--gold); }
          .awj-fb .offer.alt .detail, .awj-fb .offer.alt dt { color:#B7D3EC; }
          .awj-fb .offer.alt dl, .awj-fb .offer.alt dl div { border-color:rgba(255,255,255,.18); }
          .awj-fb .offer.alt .btn-gold { width:100%; }
          .awj-fb .offer .btn-navy { width:100%; }
          .awj-fb .offer .steps { margin:22px 0 20px; padding-left:20px; display:grid; gap:10px; font-size:16px; color:#E2EEF8; }

          .awj-fb .grid-tab { width:100%; border-collapse:collapse; margin-top:32px; background:#fff; border:1px solid var(--line); border-radius:16px; overflow:hidden; font-size:16px; }
          .awj-fb .grid-tab th, .awj-fb .grid-tab td { padding:14px 16px; text-align:right; border-bottom:1px solid var(--line); }
          .awj-fb .grid-tab th:first-child, .awj-fb .grid-tab td:first-child { text-align:left; }
          .awj-fb .grid-tab thead th { background:var(--ink); color:#fff; font-size:14px; font-weight:700; border:none; }
          .awj-fb .grid-tab tbody tr:last-child td { border-bottom:none; }
          .awj-fb .grid-tab td:last-child { font-weight:800; color:var(--navy); }
          .awj-fb .grid-tab tr.sel td { background:#E9F2FB; }
          .awj-fb .grid-tab .pick { font:inherit; font-weight:700; background:none; border:none; color:var(--navy); cursor:pointer; padding:0; text-decoration:underline; }
          .awj-fb .excl { margin-top:28px; padding:20px 24px; border:1px dashed var(--line); border-radius:14px; background:#fff; color:var(--grey); font-size:16px; }
          .awj-fb .excl b { color:var(--ink); }
          .awj-fb .pay .sizes { display:grid; grid-template-columns:repeat(5,1fr); gap:8px; }
          .awj-fb .pay .sizes button { font:inherit; font-weight:800; font-size:16px; padding:12px 0; border-radius:10px; border:2px solid var(--line); background:#fff; color:var(--grey); cursor:pointer; }
          .awj-fb .pay .sizes button[aria-pressed=true] { border-color:var(--navy); color:var(--navy); background:#E9F2FB; }
          .awj-fb .avantages { list-style:none; margin:36px 0 0; padding:0; display:grid; grid-template-columns:1fr 1fr; gap:0 48px; }
          .awj-fb .avantages li { padding:20px 0 20px 34px; border-top:1px solid var(--line); position:relative; font-size:17px; font-weight:600; }
          .awj-fb .avantages li::before { content:""; position:absolute; left:0; top:27px; width:14px; height:14px; border-radius:4px; background:var(--green); }

          .awj-fb .next { background:var(--navy); color:#fff; padding:72px 0; }
          .awj-fb .next h2 { max-width:20ch; }
          .awj-fb .next p { color:#C6DBEE; font-size:18px; max-width:56ch; margin-top:14px; }
          .awj-fb .next .acts { display:flex; flex-wrap:wrap; gap:14px; margin-top:28px; }
          .awj-fb .next .btn-line { border-color:rgba(255,255,255,.5); color:#fff; }
          .awj-fb .next .btn-line:hover { background:#fff; color:var(--navy); }

          .awj-fb .pay { background:#fff; }
          .awj-fb .pay-grid { display:grid; grid-template-columns:1fr 1fr; gap:48px; align-items:start; }
          .awj-fb .pay form { display:grid; gap:16px; }
          .awj-fb .pay label.f { display:grid; gap:6px; font-weight:700; font-size:14px; }
          .awj-fb .pay input[type=text], .awj-fb .pay input[type=tel], .awj-fb .pay input[type=email] { font:inherit; font-weight:500; padding:13px 14px; border:1.5px solid var(--line); border-radius:10px; background:#FAFCFE; color:var(--ink); width:100%; }
          .awj-fb .pay input:focus-visible { outline:3px solid var(--cyan); outline-offset:1px; }
          .awj-fb .pay .err { color:#B42318; font-size:13px; font-weight:600; }
          .awj-fb .pay .row2 { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
          .awj-fb .pay .methods { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
          .awj-fb .pay .methods button { font:inherit; font-weight:700; font-size:14px; padding:13px 10px; border-radius:10px; border:2px solid var(--line); background:#fff; color:var(--grey); cursor:pointer; }
          .awj-fb .pay .methods button[aria-pressed=true] { border-color:var(--navy); color:var(--navy); background:#E9F2FB; }
          .awj-fb .pay .opts { display:grid; gap:10px; }
          .awj-fb .pay .opts button { font:inherit; display:flex; justify-content:space-between; align-items:center; gap:16px; text-align:left; padding:13px 16px; border-radius:12px; border:2px solid var(--line); background:#fff; color:var(--ink); cursor:pointer; }
          .awj-fb .pay .opts button span { font-weight:700; font-size:15px; }
          .awj-fb .pay .opts button small { display:block; font-weight:500; font-size:13px; color:var(--grey); margin-top:2px; }
          .awj-fb .pay .opts button b { font-size:16px; white-space:nowrap; }
          .awj-fb .pay .opts button[aria-checked=true] { border-color:var(--navy); background:#E9F2FB; }
          .awj-fb .pay .agree { display:flex; gap:10px; align-items:flex-start; font-size:14px; color:var(--grey); }
          .awj-fb .pay .agree input { margin-top:3px; accent-color:var(--green); }
          .awj-fb .pay .btn { width:100%; border:none; cursor:pointer; font-family:inherit; }
          .awj-fb .pay .btn[disabled] { opacity:.6; cursor:wait; }
          .awj-fb .recap { background:var(--ink); color:#fff; border-radius:24px; padding:32px; }
          .awj-fb .recap h3 { font-size:24px; font-weight:800; }
          .awj-fb .recap dl { margin:20px 0 0; border-top:1px solid rgba(255,255,255,.18); }
          .awj-fb .recap dl div { display:flex; justify-content:space-between; gap:16px; padding:12px 0; border-bottom:1px solid rgba(255,255,255,.18); }
          .awj-fb .recap dt { color:#B7D3EC; }
          .awj-fb .recap dd { margin:0; font-weight:800; }
          .awj-fb .recap p { color:#BFD3E6; margin-top:18px; font-size:15px; }
          .awj-fb .notice { border-radius:14px; padding:16px 18px; font-weight:600; margin-bottom:22px; }
          .awj-fb .notice.ok { background:#E5F6EE; color:#00593A; }
          .awj-fb .notice.ko { background:#FDECEA; color:#8A1C12; }
          @media (max-width:760px) {
            .awj-fb .grid-tab { font-size:14px; }
            .awj-fb .grid-tab th, .awj-fb .grid-tab td { padding:10px 8px; }
            .awj-fb .pay-grid { grid-template-columns:1fr; gap:32px; }
            .awj-fb .pay .row2 { grid-template-columns:1fr; }
            .awj-fb .hero { padding:104px 0 64px; }
            .awj-fb .sec { padding:60px 0; }
            .awj-fb .offers, .awj-fb .avantages { grid-template-columns:1fr; }
            .awj-fb .offer { padding:30px 24px; }
          }
        `}</style>

        {/* ── Haut de page ── */}
        <header className="hero">
          <div className="wrap">
            <span className="pill">Mutuelle santé 2027</span>
            <h1>La Formule Basique</h1>
            <p className="sub">
              Consultez un médecin en ligne et achetez vos médicaments en pharmacie à moitié prix, pour vous et votre foyer.
            </p>
            <div className="big">
              <div>{B.reduction_teleconsultation}<span>sur les téléconsultations</span></div>
              <div>{B.reduction_pharmacie}<span>sur les médicaments en pharmacie</span></div>
            </div>
          </div>
        </header>

        {/* ── Vidéo ── */}
        <VideoPitch
          title="La Formule Basique en 14 secondes"
          text="50 % sur les téléconsultations et 50 % sur les médicaments en pharmacie. Adhésion unique pour tout le foyer."
          ctaLabel="Payer maintenant"
          ctaTo="#payer"
          secondaryLabel="Voir les 4 formules 2027"
          secondaryTo="/formules"
        />

        {/* ── L'offre ── */}
        <section className="sec" id="offres">
          <div className="wrap">
            <h2>Un tarif selon la taille de votre foyer</h2>
            <p className="lede">L'adhésion de {B.frais_adhesion} F se paie une seule fois, quel que soit le nombre de personnes. Le solde se règle en 2 versements égaux : {B.echeances}.</p>

            <table className="grid-tab">
              <thead>
                <tr><th>Foyer</th><th>Adhésion</th><th>2 versements de</th><th>Total 12 mois</th></tr>
              </thead>
              <tbody>
                {GRILLE_BASIQUE.map((g) => (
                  <tr key={g.personnes} className={g.personnes === nb ? "sel" : ""}>
                    <td><button type="button" className="pick" onClick={() => { setNb(g.personnes); document.getElementById("payer")?.scrollIntoView({ behavior: "smooth" }); }}>{g.label}</button></td>
                    <td>{fmt(g.adhesion)} F</td>
                    <td>{fmt(g.versement)} F</td>
                    <td>{fmt(g.total)} F</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="excl">
              <b>Non couvert par la Formule Basique :</b> {B.exclusions.join(", ").toLowerCase()}. Pour ces soins, choisissez un gestionnaire maladie.
            </div>
          </div>
        </section>

        {/* ── Paiement ── */}
        <section className="sec pay" id="payer">
          <div className="wrap">
            {retour === "ok" && (
              <div className="notice ok" role="status">
                Paiement reçu, merci. S'il vous reste un versement à régler (adhésion ou mensualité), revenez ici avec le même numéro de téléphone. Notre équipe vous contacte sur ce numéro pour activer votre carte.
              </div>
            )}
            {retour === "echec" && (
              <div className="notice ko" role="alert">
                Le paiement n'a pas abouti. Aucun montant n'a été débité par Awoundjô. Vous pouvez réessayer ci-dessous.
              </div>
            )}
            <div className="pay-grid">
              <div>
                <h2>Payer ma Formule Basique</h2>
                <p className="lede">Paiement sécurisé par Mobile Money. Vous serez redirigé vers la page de votre opérateur.</p>
                <form onSubmit={handlePay} noValidate style={{ marginTop: 28 }}>
                  <label className="f">Nom complet
                    <input type="text" autoComplete="name" value={form.name} onChange={set("name")} />
                    {errors.name && <span className="err">{errors.name}</span>}
                  </label>
                  <label className="f">Téléphone
                    <input type="tel" autoComplete="tel" inputMode="tel" placeholder="07 00 00 00 00" value={form.phone} onChange={set("phone")} />
                    {errors.phone && <span className="err">{errors.phone}</span>}
                  </label>
                  <div className="row2">
                    <label className="f">E-mail (facultatif)
                      <input type="email" autoComplete="email" value={form.email} onChange={set("email")} />
                    </label>
                    <label className="f">Ville (facultatif)
                      <input type="text" autoComplete="address-level2" placeholder="Ex : Abidjan" value={form.city} onChange={set("city")} />
                    </label>
                  </div>
                  <label className="f">Code de parrainage (facultatif)
                    <input type="text" value={form.parrain} onChange={set("parrain")} placeholder="Si quelqu'un vous a parrainé" />
                  </label>

                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>Nombre de personnes à couvrir</div>
                    <div className="sizes">
                      {GRILLE_BASIQUE.map((g) => (
                        <button key={g.personnes} type="button" aria-pressed={nb === g.personnes} onClick={() => setNb(g.personnes)}>{g.personnes}</button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>Que souhaitez-vous payer maintenant ?</div>
                    <div className="opts" role="radiogroup" aria-label="Montant à payer">
                      {OPTIONS.map((o) => (
                        <button key={o.id} type="button" role="radio" aria-checked={versement === o.id} onClick={() => setVersement(o.id)}>
                          <span>{o.label}<small>{o.note}</small></span>
                          <b>{fmt(o.montant)} F</b>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>Méthode de paiement</div>
                    <div className="methods">
                      {METHODES.map((m) => (
                        <button key={m.id} type="button" aria-pressed={methode === m.id} onClick={() => setMethode(m.id)}>{m.label}</button>
                      ))}
                    </div>
                  </div>

                  <label className="agree">
                    <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                    <span>J'accepte les <a href="/politiques#cgu" style={{ color: "var(--navy)", fontWeight: 700 }}>conditions générales d'utilisation</a>. Je comprends que la Formule Basique couvre uniquement la téléconsultation et les médicaments en pharmacie (50 %).</span>
                  </label>
                  {errors.agreed && <span className="err">{errors.agreed}</span>}
                  {feedback && <div className="notice ko" role="alert" style={{ marginBottom: 0 }}>{feedback.msg}</div>}

                  <button type="submit" className="btn btn-gold" disabled={submitting}>
                    {submitting ? "Redirection en cours..." : `Payer ${fmt(montantChoisi)} F`}
                  </button>
                </form>
              </div>

              <aside className="recap">
                <h3>Votre commande</h3>
                <dl>
                  <div><dt>Ce paiement</dt><dd>{fmt(montantChoisi)} F</dd></div>
                  <div><dt>Foyer</dt><dd>{G.label}</dd></div>
                  <div><dt>Adhésion (une fois)</dt><dd>{fmt(G.adhesion)} F</dd></div>
                  <div><dt>Solde (2 x {fmt(G.versement)} F)</dt><dd>{fmt(G.solde)} F</dd></div>
                  <div><dt>Total de la formule</dt><dd>{fmt(TOTAL)} F</dd></div>
                </dl>
                <p>Payez l'adhésion, puis le solde en 2 versements égaux ({ech1} puis {ech2}). Pour chaque versement, utilisez le même numéro de téléphone. Avantages : 50 % sur les téléconsultations et sur les médicaments en pharmacie.</p>
              </aside>
            </div>
          </div>
        </section>

        {/* ── Ce que vous obtenez ── */}
        <section className="sec sec-white">
          <div className="wrap">
            <h2>Ce qui est inclus</h2>
            <ul className="avantages">
              {B.avantages.map((a) => <li key={a}>{a}</li>)}
            </ul>
          </div>
        </section>

        {/* ── Suite ── */}
        <section className="next">
          <div className="wrap">
            <h2>Besoin d'une couverture plus large ?</h2>
            <p>
              Avec un gestionnaire maladie (Novelia ou Vitalis), les formules Classic, Aisance, Harmony et Premium couvrent de 80 % à 100 % de vos soins, y compris cliniques, hôpitaux et laboratoires. Vous pouvez aussi passer à un gestionnaire depuis votre espace adhérent.
            </p>
            <div className="acts">
              <Link to="/adhesion?type=reservation" className="btn btn-gold">Réserver ma place 2027</Link>
              <Link to="/formules" className="btn btn-line">Comparer les 4 formules</Link>
              <Link to="/reseau" className="btn btn-line">Voir les pharmacies partenaires</Link>
            </div>
          </div>
        </section>
      </div>

      <Footer />
      <WhatsAppFloat />
    </>
  );
}
