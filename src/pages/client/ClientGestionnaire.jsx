// src/pages/client/ClientGestionnaire.jsx
// Passer de la Formule Basique à un gestionnaire maladie (Novelia / Vitalis).
// Flux : demande (contrat PENDING) → paiement Jeko de la réservation → validation admin → ACTIVE.
import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { getClientData } from "../../clientApi";
import { GESTIONNAIRE_PLANS } from "../../data/constants";
import { useRegime } from "../../utils/regime";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000";
const RESERVATION_FEE = 15000;
const fcfa = (n) => new Intl.NumberFormat("fr-FR").format(n) + " F";

const METHODES = [
  { id: "orange", label: "Orange Money" },
  { id: "wave",   label: "Wave" },
  { id: "mtn",    label: "MTN MoMo" },
  { id: "moov",   label: "Moov Money" },
];

const token = () => { try { return localStorage.getItem("client_token"); } catch { return null; } };

async function call(path, options = {}) {
  const r = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}`, ...(options.headers || {}) },
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.error || d?.message || "Erreur serveur");
  return d;
}

export default function ClientGestionnaire() {
  const client = getClientData();
  const regime = useRegime(client);
  const [params] = useSearchParams();
  const retour = params.get("paiement");

  const [contrat, setContrat] = useState(undefined); // undefined = chargement
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [gestionnaire, setGestionnaire] = useState("NOVELIA");
  const [formule, setFormule] = useState("CLASSIC");
  const [composition, setComposition] = useState("solo");
  const [phone, setPhone] = useState(client?.phone || "");
  const [methode, setMethode] = useState("orange");

  const load = useCallback(async () => {
    try {
      const d = await call("/api/gestionnaires/me");
      setContrat(d?.data?.contrat || null);
    } catch (e) { setError(e.message); setContrat(null); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const plan = GESTIONNAIRE_PLANS.find((p) => p.slug === formule) || GESTIONNAIRE_PLANS[0];

  async function payer(c) {
    if (phone.replace(/\D/g, "").length < 8) { setError("Entrez un numéro de téléphone valide pour le paiement."); return; }
    const BASE = window.location.origin;
    const pl = GESTIONNAIRE_PLANS.find((p) => p.slug === c.formule);
    const res = await fetch(`${API}/api/payments/jeko/init`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: RESERVATION_FEE,
        description: `Passage gestionnaire ${c.gestionnaire} — ${pl?.name || c.formule} (réservation)`,
        client_name: client?.name || "Adhérent",
        client_phone: phone.trim(),
        type: "reservation",
        role: "RESERVATION_GESTIONNAIRE_2027",
        form_data: {
          name: client?.name || "",
          phone: phone.trim(),
          formule_souhaitee: c.formule,
          composition_souhaitee: c.composition,
          montant_reservation: RESERVATION_FEE,
          gestionnaire: c.gestionnaire,
          contract_id: c.id,
          client_id: client?.id,
          origine: "BASCULE_ESPACE_ADHERENT",
        },
        jeko_method: methode,
        success_url: `${BASE}/client/gestionnaire?paiement=ok`,
        failure_url: `${BASE}/client/gestionnaire?paiement=echec`,
      }),
    });
    const d = await res.json().catch(() => ({}));
    const url = d?.data?.redirect_url || d?.redirect_url;
    if (!res.ok || !url) throw new Error(d?.error || d?.message || "Lien de paiement indisponible. Réessayez.");
    window.location.href = url;
  }

  async function demander(e) {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const d = await call("/api/gestionnaires/demande", {
        method: "POST", body: JSON.stringify({ gestionnaire, formule, composition }),
      });
      await payer(d.data.contrat);
    } catch (err) { setError(err.message); await load(); }
    finally { setBusy(false); }
  }

  async function reprendrePaiement() {
    setError(""); setBusy(true);
    try { await payer(contrat); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  async function annuler() {
    if (!window.confirm("Annuler votre demande ?")) return;
    setError(""); setBusy(true);
    try { await call("/api/gestionnaires/demande", { method: "DELETE" }); await load(); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  const open = contrat && (contrat.status === "PENDING" || contrat.status === "ACTIVE");
  const planOf = (slug) => GESTIONNAIRE_PLANS.find((p) => p.slug === slug);

  return (
    <div style={st.page}>
      <h1 style={st.h1}>Gestionnaire maladie</h1>
      <p style={st.lead}>
        Avec la Formule Basique, vous bénéficiez de 50 % sur les téléconsultations et les médicaments en pharmacie.
        Un gestionnaire maladie (Novelia ou Vitalis) couvre de 80 % à 100 % de vos soins, y compris cliniques, hôpitaux et laboratoires.
      </p>

      {retour === "ok" && <div style={{ ...st.note, ...st.ok }}>Paiement reçu. Votre demande est transmise à notre équipe pour validation.</div>}
      {retour === "echec" && <div style={{ ...st.note, ...st.ko }}>Le paiement n'a pas abouti. Vous pouvez réessayer ci-dessous.</div>}
      {error && <div style={{ ...st.note, ...st.ko }} role="alert">{error}</div>}

      {contrat === undefined && <p style={st.muted}>Chargement…</p>}

      {contrat && contrat.status === "ACTIVE" && (
        <div style={st.card}>
          <div style={st.badgeOk}>Contrat actif</div>
          <h2 style={st.h2}>{contrat.gestionnaire} — {planOf(contrat.formule)?.name || contrat.formule}</h2>
          <dl style={st.dl}>
            <div><dt>Composition</dt><dd>{contrat.composition === "famille" ? "Famille" : "Solo"}</dd></div>
            {contrat.numero_gestionnaire && <div><dt>N° de contrat</dt><dd>{contrat.numero_gestionnaire}</dd></div>}
            {contrat.start_date && <div><dt>Début de couverture</dt><dd>{String(contrat.start_date).slice(0, 10)}</dd></div>}
          </dl>
          {regime !== "GESTIONNAIRE" && <p style={st.muted}>Votre couverture gestionnaire démarre à la date indiquée. Jusque-là, la Formule Basique s'applique.</p>}
        </div>
      )}

      {contrat && contrat.status === "PENDING" && (
        <div style={st.card}>
          <div style={st.badgeWait}>{contrat.reservation_paid_at ? "En cours de validation" : "Réservation à payer"}</div>
          <h2 style={st.h2}>{contrat.gestionnaire} — {planOf(contrat.formule)?.name || contrat.formule}</h2>
          <p style={st.muted}>
            {contrat.reservation_paid_at
              ? "Votre réservation est payée. Notre équipe valide votre dossier et vous contacte. Votre Formule Basique reste active en attendant."
              : `Pour enregistrer votre demande, réglez la réservation de ${fcfa(RESERVATION_FEE)}.`}
          </p>
          {!contrat.reservation_paid_at && (
            <>
              <PayFields phone={phone} setPhone={setPhone} methode={methode} setMethode={setMethode} />
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
                <button style={st.btn} disabled={busy} onClick={reprendrePaiement}>{busy ? "Redirection…" : `Payer ${fcfa(RESERVATION_FEE)}`}</button>
                <button style={st.btnLine} disabled={busy} onClick={annuler}>Annuler ma demande</button>
              </div>
            </>
          )}
        </div>
      )}

      {contrat && contrat.status === "REJECTED" && (
        <div style={{ ...st.note, ...st.ko }}>
          Votre dernière demande n'a pas pu être acceptée{contrat.notes ? ` : ${contrat.notes}` : "."} Vous pouvez en faire une nouvelle ci-dessous.
        </div>
      )}

      {contrat !== undefined && !open && (
        <form onSubmit={demander} style={st.card}>
          <h2 style={st.h2}>Passer à un gestionnaire</h2>

          <div style={st.label}>Gestionnaire</div>
          <div style={st.row}>
            {["NOVELIA", "VITALIS"].map((g) => (
              <button key={g} type="button" aria-pressed={gestionnaire === g} onClick={() => setGestionnaire(g)}
                style={{ ...st.choice, ...(gestionnaire === g ? st.choiceOn : null) }}>{g === "NOVELIA" ? "Novelia" : "Vitalis"}</button>
            ))}
          </div>

          <div style={st.label}>Formule</div>
          <div style={st.grid}>
            {GESTIONNAIRE_PLANS.map((p) => (
              <button key={p.slug} type="button" aria-pressed={formule === p.slug} onClick={() => setFormule(p.slug)}
                style={{ ...st.choice, ...(formule === p.slug ? st.choiceOn : null), textAlign: "left" }}>
                <b>{p.name}</b>
                <span style={{ display: "block", fontSize: 12, fontWeight: 500 }}>{p.couverture} de couverture</span>
              </button>
            ))}
          </div>

          <div style={st.label}>Pour qui ?</div>
          <div style={st.row}>
            {[["solo", "Moi seul(e)"], ["famille", "Ma famille"]].map(([id, lb]) => (
              <button key={id} type="button" aria-pressed={composition === id} onClick={() => setComposition(id)}
                style={{ ...st.choice, ...(composition === id ? st.choiceOn : null) }}>{lb}</button>
            ))}
          </div>

          <p style={st.muted}>
            Prime annuelle {plan.name} ({composition === "famille" ? "famille" : "solo"}) : <b>{plan.particulier[composition]} F</b>.
            {" "}Hors surprimes éventuelles (pathologies déclarées, 55 ans et plus), étudiées par le gestionnaire.
          </p>

          <PayFields phone={phone} setPhone={setPhone} methode={methode} setMethode={setMethode} />

          <p style={st.muted}>
            Vous réglez maintenant une réservation de {fcfa(RESERVATION_FEE)}. Notre équipe valide ensuite votre dossier avec le gestionnaire.
            Votre Formule Basique reste active jusqu'au début de votre couverture gestionnaire.
          </p>
          <button type="submit" style={st.btn} disabled={busy}>{busy ? "Redirection…" : `Réserver pour ${fcfa(RESERVATION_FEE)}`}</button>
        </form>
      )}
    </div>
  );
}

function PayFields({ phone, setPhone, methode, setMethode }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div style={st.label}>Téléphone Mobile Money</div>
      <input style={st.input} type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07 00 00 00 00" />
      <div style={st.label}>Moyen de paiement</div>
      <div style={st.grid}>
        {METHODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={methode === m.id} onClick={() => setMethode(m.id)}
            style={{ ...st.choice, ...(methode === m.id ? st.choiceOn : null) }}>{m.label}</button>
        ))}
      </div>
    </div>
  );
}

const st = {
  page:  { maxWidth: 640, margin: "0 auto", padding: "20px 16px 96px", fontFamily: "Inter, system-ui, sans-serif", color: "#06223F" },
  h1:    { fontSize: 24, fontWeight: 800, margin: "0 0 8px" },
  h2:    { fontSize: 18, fontWeight: 800, margin: "6px 0 10px" },
  lead:  { fontSize: 14, color: "#46607A", lineHeight: 1.6, margin: "0 0 18px" },
  muted: { fontSize: 13, color: "#46607A", lineHeight: 1.6, margin: "10px 0" },
  card:  { background: "#fff", border: "1px solid #D8E3EE", borderRadius: 16, padding: "20px 18px", marginBottom: 18 },
  note:  { borderRadius: 12, padding: "12px 14px", fontSize: 13.5, fontWeight: 600, marginBottom: 14 },
  ok:    { background: "#E5F6EE", color: "#00593A" },
  ko:    { background: "#FDECEA", color: "#8A1C12" },
  badgeOk:   { display: "inline-block", fontSize: 12, fontWeight: 700, padding: "4px 10px", borderRadius: 99, background: "#E5F6EE", color: "#00593A" },
  badgeWait: { display: "inline-block", fontSize: 12, fontWeight: 700, padding: "4px 10px", borderRadius: 99, background: "#FFF4D6", color: "#7A5A00" },
  dl:    { margin: 0, display: "grid", gap: 6, fontSize: 14 },
  label: { fontSize: 12, fontWeight: 700, margin: "14px 0 6px" },
  row:   { display: "flex", gap: 8, flexWrap: "wrap" },
  grid:  { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
  choice:   { font: "inherit", fontSize: 14, fontWeight: 600, padding: "11px 14px", borderRadius: 10, border: "2px solid #D8E3EE", background: "#fff", color: "#46607A", cursor: "pointer" },
  choiceOn: { borderColor: "#01417E", background: "#E9F2FB", color: "#01417E" },
  input: { width: "100%", boxSizing: "border-box", font: "inherit", fontSize: 14, padding: "12px 14px", borderRadius: 10, border: "1.5px solid #D8E3EE" },
  btn:     { font: "inherit", fontWeight: 800, fontSize: 15, padding: "14px 20px", borderRadius: 12, border: "none", background: "#01417E", color: "#fff", cursor: "pointer", width: "100%", marginTop: 6 },
  btnLine: { font: "inherit", fontWeight: 700, fontSize: 14, padding: "12px 16px", borderRadius: 12, border: "2px solid #01417E", background: "#fff", color: "#01417E", cursor: "pointer" },
};
