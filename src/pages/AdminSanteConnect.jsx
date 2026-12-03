// src/pages/AdminSanteConnect.jsx
// Abonnés Awoundjô Santé Connect : statuts, paiements, confirmation manuelle avec preuve.
//   GET  /api/sante-connect/admin/abonnes?search=
//   POST /api/sante-connect/admin/paiements/:id/confirmer  { mode, preuve }
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000";
const fcfa = (n) => new Intl.NumberFormat("fr-FR").format(n || 0) + " F";
const jour = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "—");
const TYPES = { ADHESION: "Frais d'adhésion", VERSEMENT_1: "1er versement (couverture)", VERSEMENT_2: "2e versement (solde)" };
const MEDICAL = { ACTIF: "#00793F", INACTIF: "#64748B", EXPIRE: "#B42318" };

function Stats({ call, token }) {
  const [f, setF] = useState({ periode: "", commune: "" });
  const [d, setD] = useState(null); const [err, setErr] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(); if (f.periode) q.set("periode", f.periode); if (f.commune) q.set("commune", f.commune);
    call(`/api/sante-connect/admin/stats?${q}`).then((r) => setD(r.data)).catch((e) => setErr(e.message));
  }, [call, f]);
  async function exporter() {
    try {
      const r = await fetch(`${API}/api/sante-connect/admin/export.csv`, { headers: { Authorization: `Bearer ${token}` } });
      if (!r.ok) throw new Error("Export impossible");
      const url = URL.createObjectURL(await r.blob()); const a = document.createElement("a");
      a.href = url; a.download = "sante-connect-abonnes.csv"; a.click(); URL.revokeObjectURL(url);
    } catch (e) { setErr(e.message); }
  }
  const T = ({ l, v, sub }) => (<div style={s.tuile}><div style={s.muted}>{l}</div><div style={{ fontSize: 24, fontWeight: 800 }}>{v}</div>{sub && <div style={s.muted}>{sub}</div>}</div>);
  return (
    <div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "12px 0" }}>
        <select style={{ ...s.input, width: "auto" }} value={f.periode} onChange={(e) => setF({ ...f, periode: e.target.value })}>
          <option value="">Toute la période</option><option value="jour">Aujourd'hui</option><option value="semaine">Cette semaine</option><option value="mois">Ce mois</option><option value="annee">Cette année</option>
        </select>
        <select style={{ ...s.input, width: "auto" }} value={f.commune} onChange={(e) => setF({ ...f, commune: e.target.value })}>
          <option value="">Toutes les communes</option>{(d?.communes || []).map((c) => <option key={c}>{c}</option>)}
        </select>
        <button style={s.btnLine} onClick={exporter}>Exporter (Excel)</button>
        <button style={s.btnLine} onClick={() => window.print()}>Imprimer / PDF</button>
      </div>
      {err && <div style={{ ...s.msg, ...s.ko }}>{err}</div>}
      {d && (<>
        <p style={s.muted}>La période filtre les inscriptions (date d'inscription) et les encaissements (date de confirmation). Les soldes restants et retards sont toujours ceux d'aujourd'hui.</p>
        <h3 style={s.h3}>Adhérents</h3>
        <div style={s.grid}>
          <T l="Total" v={d.adherents.total} /><T l="Actifs" v={d.adherents.actifs} /><T l="En attente d'activation" v={d.adherents.en_attente_activation} />
          <T l="Expirés" v={d.adherents.expires} /><T l="Nouvelles inscriptions" v={d.adherents.nouvelles_inscriptions} /><T l="Renouvellements" v={d.adherents.renouvellements} />
        </div>
        <h3 style={s.h3}>Finances</h3>
        <div style={s.grid}>
          <T l="Frais d'adhésion encaissés" v={fcfa(d.finances.frais_adhesion)} /><T l="Premiers versements" v={fcfa(d.finances.premieres_mensualites)} />
          <T l="Seconds versements" v={fcfa(d.finances.deuxiemes_mensualites)} /><T l="Total encaissé" v={fcfa(d.finances.total_encaisse)} />
          <T l="Reste à percevoir" v={fcfa(d.finances.reste_a_percevoir)} /><T l="Échéances en retard" v={d.finances.echeances_en_retard} sub={fcfa(d.finances.echeances_en_retard_montant)} />
        </div>
        <h3 style={s.h3}>Assistance</h3>
        <div style={s.grid}><T l="Réclamations en cours" v={d.reclamations.en_cours} sub={`${d.reclamations.total} au total`} /></div>
        {d.medical && (<>
          <h3 style={s.h3}>Téléconsultation</h3>
          <div style={s.grid}>
            <T l="Téléconsultations réalisées" v={d.medical.teleconsultations} /><T l="Rendez-vous à confirmer" v={d.medical.rdv_en_attente} />
            <T l="Médecins actifs" v={d.medical.medecins_actifs} /><T l="Médecins en attente de validation" v={d.medical.medecins_en_attente} />
            <T l="Ordonnances émises" v={d.medical.ordonnances} />
          </div></>)}
        <p style={s.muted}>Pharmacies, orientations et réductions : indicateurs ajoutés avec le module pharmacies.</p>
      </>)}
    </div>
  );
}

function Reclamations({ call }) {
  const [rows, setRows] = useState([]); const [rep, setRep] = useState({}); const [msg, setMsg] = useState(null);
  const load = useCallback(() => call("/api/sante-connect/admin/reclamations").then((r) => setRows(r.data?.reclamations || [])).catch((e) => setMsg(e.message)), [call]);
  useEffect(() => { load(); }, [load]);
  async function repondre(id, statut) {
    try { await call(`/api/sante-connect/admin/reclamations/${id}/repondre`, { method: "POST", body: JSON.stringify({ reponse: rep[id] || "", statut }) }); setRep({ ...rep, [id]: "" }); load(); }
    catch (e) { setMsg(e.message); }
  }
  return (
    <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
      {msg && <div style={{ ...s.msg, ...s.ko }}>{msg}</div>}
      {!rows.length && <p style={s.muted}>Aucune réclamation.</p>}
      {rows.map((r) => (
        <div key={r.id} style={s.card}>
          <div><b>{r.objet}</b> <span style={{ ...s.badge, color: r.statut === "RESOLUE" ? "#00793F" : "#B45309", borderColor: r.statut === "RESOLUE" ? "#00793F" : "#B45309" }}>{r.statut}</span></div>
          <div style={s.muted}>{r.prenoms} {r.nom} · {r.numero} · {r.telephone} · {r.categorie} · {jour(r.created_at)}</div>
          <p style={{ margin: "8px 0", fontSize: 14 }}>{r.message}</p>
          {r.reponse && <p style={{ ...s.muted, background: "#F1F6FB", padding: 8, borderRadius: 8 }}>Réponse ({jour(r.repondu_le)}) : {r.reponse}</p>}
          {r.statut !== "RESOLUE" && (<>
            <textarea style={{ ...s.input, minHeight: 70 }} placeholder="Votre réponse à l'adhérent" value={rep[r.id] || ""} onChange={(e) => setRep({ ...rep, [r.id]: e.target.value })} />
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button style={s.btn} onClick={() => repondre(r.id, "RESOLUE")}>Répondre et clôturer</button>
              <button style={s.btnLine} onClick={() => repondre(r.id, "EN_COURS")}>Répondre, laisser en cours</button>
            </div>
          </>)}
        </div>
      ))}
    </div>
  );
}

const STATUT_MED = { EN_ATTENTE: ["#B45309", "En attente"], VALIDE: ["#00793F", "Validé"], REFUSE: ["#B42318", "Refusé"], SUSPENDU: ["#B42318", "Suspendu"] };

function Medecins({ call }) {
  const [rows, setRows] = useState([]); const [msg, setMsg] = useState(null); const [motif, setMotif] = useState({}); const [verif, setVerif] = useState({}); const [spec, setSpec] = useState("");
  const load = useCallback(() => call("/api/sante-connect/admin/medecins").then((r) => setRows(r.data?.medecins || [])).catch((e) => setMsg({ ko: true, t: e.message })), [call]);
  useEffect(() => { load(); }, [load]);
  async function statut(id, st) {
    try { await call(`/api/sante-connect/admin/medecins/${id}/statut`, { method: "POST", body: JSON.stringify({ statut: st, motif: motif[id] || "", verifie: !!verif[id] }) }); setMsg({ t: "Statut mis à jour." }); load(); }
    catch (e) { setMsg({ ko: true, t: e.message }); }
  }
  async function ajouterSpec() {
    try { await call("/api/sante-connect/admin/specialites", { method: "POST", body: JSON.stringify({ nom: spec }) }); setSpec(""); setMsg({ t: "Spécialité ajoutée." }); }
    catch (e) { setMsg({ ko: true, t: e.message }); }
  }
  return (
    <div style={{ marginTop: 14 }}>
      {msg && <div style={{ ...s.msg, ...(msg.ko ? s.ko : s.ok) }}>{msg.t}</div>}
      <p style={s.sub}>Validez un médecin uniquement après avoir vérifié son inscription à l'Ordre des médecins. Un médecin suspendu perd l'accès immédiatement.</p>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input style={s.input} value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="Ajouter une spécialité (ex. Ophtalmologie)" />
        <button style={s.btn} onClick={ajouterSpec}>Ajouter</button>
      </div>
      {!rows.length && <p style={s.muted}>Aucune demande de médecin.</p>}
      <div style={{ display: "grid", gap: 10 }}>
        {rows.map((m) => { const [c, l] = STATUT_MED[m.statut]; return (
          <div key={m.id} style={s.card}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div><b>Dr {m.prenoms} {m.nom}</b> · {m.specialite}<div style={s.muted}>N° Ordre : <b>{m.numero_ordre}</b> · {m.telephone} · {m.email} · demande du {jour(m.created_at)} · {m.consultations} consultation(s)</div>
                {m.presentation && <div style={s.muted}>{m.presentation}</div>}{m.motif_statut && <div style={s.muted}>Motif : {m.motif_statut}</div>}</div>
              <span style={{ ...s.badge, color: c, borderColor: c, alignSelf: "flex-start" }}>{l}</span>
            </div>
            <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
              {m.statut !== "VALIDE" && <label style={{ fontSize: 13 }}><input type="checkbox" checked={!!verif[m.id]} onChange={(e) => setVerif({ ...verif, [m.id]: e.target.checked })} /> J'ai vérifié l'inscription à l'Ordre et le droit d'exercer</label>}
              <input style={s.input} placeholder="Motif (obligatoire pour refuser ou suspendre)" value={motif[m.id] || ""} onChange={(e) => setMotif({ ...motif, [m.id]: e.target.value })} />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {m.statut !== "VALIDE" && <button style={s.btn} onClick={() => statut(m.id, "VALIDE")}>Valider</button>}
                {m.statut === "EN_ATTENTE" && <button style={s.btnLine} onClick={() => statut(m.id, "REFUSE")}>Refuser</button>}
                {m.statut === "VALIDE" && <button style={s.btnLine} onClick={() => statut(m.id, "SUSPENDU")}>Suspendre</button>}
              </div>
            </div>
          </div>); })}
      </div>
    </div>
  );
}

export default function AdminSanteConnect() {
  const { token } = useAuth();
  const [vue, setVue] = useState("abonnes");
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [modal, setModal] = useState(null); // { paiement, abonne, mode, preuve }

  const call = useCallback(async (path, options = {}) => {
    const r = await fetch(`${API}${path}`, { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d?.error || d?.message || "Erreur serveur");
    return d;
  }, [token]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await call(`/api/sante-connect/admin/abonnes?search=${encodeURIComponent(search)}&limit=100`);
      setRows(d.data?.abonnes || []);
    } catch (e) { setMsg({ ko: true, t: e.message }); }
    finally { setLoading(false); }
  }, [call, search]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function confirmer() {
    try {
      const d = await call(`/api/sante-connect/admin/paiements/${modal.paiement.id}/confirmer`, {
        method: "POST", body: JSON.stringify({ mode: modal.mode, preuve: modal.preuve }),
      });
      setMsg({ t: d.data?.couverture_demarree ? "Paiement confirmé. La couverture démarre maintenant." : "Paiement confirmé." });
      setModal(null); load();
    } catch (e) { setMsg({ ko: true, t: e.message }); }
  }

  return (
    <div style={s.page}>
      <h1 style={s.h1}>Santé Connect — abonnés</h1>
      <p style={s.sub}>Abonnement annuel de 50 000 F (15 000 F d'adhésion + 2 × 17 500 F). La couverture démarre à la confirmation du premier versement de 17 500 F. Un paiement ne se confirme ici qu'avec une preuve vérifiée ; les paiements Jeko se confirment automatiquement.</p>
      <div style={{ display: "flex", gap: 8, margin: "0 0 12px" }}>
        {[["abonnes", "Abonnés"], ["stats", "Tableau de bord"], ["med", "Médecins"], ["recl", "Réclamations"]].map(([id, lb]) => (
          <button key={id} onClick={() => setVue(id)} style={vue === id ? s.btn : s.btnLine}>{lb}</button>))}
      </div>
      {vue === "stats" && <Stats call={call} token={token} />}
      {vue === "med" && <Medecins call={call} />}
      {vue === "recl" && <Reclamations call={call} />}
      {vue === "abonnes" && <>
      <input style={s.input} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher : nom, numéro SC-…, téléphone" />
      {msg && <div style={{ ...s.msg, ...(msg.ko ? s.ko : s.ok) }}>{msg.t}</div>}
      {loading && <p style={s.muted}>Chargement…</p>}
      {!loading && rows.length === 0 && <p style={s.muted}>Aucun abonné.</p>}

      <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
        {rows.map((a) => (
          <div key={a.id} style={s.card}>
            <button style={s.head} onClick={() => setOpen(open === a.id ? null : a.id)}>
              <div style={{ textAlign: "left" }}>
                <b>{a.prenoms} {a.nom}</b> <span style={s.muted}>{a.numero} · {a.telephone} · {a.ville}</span>
                <div style={{ fontSize: 13, marginTop: 3 }}>{a.libelle_financier} · reste {fcfa(a.reste)}</div>
              </div>
              <span style={{ ...s.badge, color: MEDICAL[a.statut_medical], borderColor: MEDICAL[a.statut_medical] }}>{a.libelle_medical}</span>
            </button>
            {open === a.id && (
              <div style={{ marginTop: 10 }}>
                <div style={s.muted}>Couverture : {jour(a.date_debut)} → {jour(a.date_fin)}</div>
                {a.paiements.map((p) => (
                  <div key={p.id} style={s.pay}>
                    <div>
                      <b>{TYPES[p.type]}</b> — {fcfa(p.montant)}
                      <div style={s.muted}>Échéance {jour(p.echeance)}{p.statut === "CONFIRME" ? ` · confirmé le ${jour(p.confirme_le)} (${p.mode || "—"})` : ""}</div>
                    </div>
                    {p.statut === "CONFIRME"
                      ? <span style={{ ...s.badge, color: "#00793F", borderColor: "#00793F" }}>Confirmé</span>
                      : <button style={s.btn} onClick={() => setModal({ paiement: p, abonne: a, mode: "ESPECES", preuve: "" })}>Confirmer</button>}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      </>}

      {modal && (
        <div style={s.overlay} onClick={() => setModal(null)}>
          <div style={s.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>Confirmer le paiement</h2>
            <p style={s.muted}>{modal.abonne.prenoms} {modal.abonne.nom} — {TYPES[modal.paiement.type]} — {fcfa(modal.paiement.montant)}</p>
            <label style={s.lab}>Mode de paiement
              <select style={s.input} value={modal.mode} onChange={(e) => setModal({ ...modal, mode: e.target.value })}>
                {["ESPECES", "WAVE", "ORANGE", "MTN", "MOOV", "VIREMENT"].map((m) => <option key={m}>{m}</option>)}
              </select>
            </label>
            <label style={s.lab}>Preuve vérifiée (référence de transaction, n° de reçu…)
              <input style={s.input} value={modal.preuve} onChange={(e) => setModal({ ...modal, preuve: e.target.value })} />
            </label>
            <p style={{ ...s.muted, margin: "6px 0" }}>Vérifiez la preuve avant de confirmer : l'action est enregistrée à votre nom et ne peut pas être annulée ici.</p>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button style={s.btn} onClick={confirmer}>Confirmer le paiement</button>
              <button style={s.btnLine} onClick={() => setModal(null)}>Annuler</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { maxWidth: 900, margin: "0 auto", padding: "24px 16px 80px", fontFamily: "Inter, system-ui, sans-serif", color: "#06223F" },
  h1: { fontSize: 24, fontWeight: 800, margin: "0 0 6px" },
  sub: { fontSize: 14, color: "#46607A", margin: "0 0 16px", lineHeight: 1.6 },
  muted: { fontSize: 13, color: "#64748B" },
  input: { width: "100%", boxSizing: "border-box", font: "inherit", fontSize: 14, padding: "11px 13px", borderRadius: 10, border: "1.5px solid #D8E3EE" },
  msg: { borderRadius: 10, padding: "10px 14px", fontSize: 13.5, fontWeight: 600, margin: "12px 0 0" },
  ok: { background: "#E5F6EE", color: "#00593A" }, ko: { background: "#FDECEA", color: "#8A1C12" },
  card: { background: "#fff", border: "1px solid #D8E3EE", borderRadius: 14, padding: "12px 16px" },
  head: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, width: "100%", background: "none", border: "none", font: "inherit", color: "inherit", cursor: "pointer", padding: 0 },
  badge: { fontSize: 11, fontWeight: 800, padding: "3px 9px", borderRadius: 99, border: "1.5px solid", whiteSpace: "nowrap" },
  pay: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid #EEF3F8", fontSize: 14 },
  btn: { font: "inherit", fontWeight: 700, fontSize: 13, padding: "9px 16px", borderRadius: 10, border: "none", background: "#01417E", color: "#fff", cursor: "pointer" },
  btnLine: { font: "inherit", fontWeight: 700, fontSize: 13, padding: "9px 16px", borderRadius: 10, border: "1.5px solid #01417E", background: "#fff", color: "#01417E", cursor: "pointer" },
  overlay: { position: "fixed", inset: 0, background: "rgba(6,34,63,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 1000 },
  modal: { background: "#fff", borderRadius: 16, padding: 22, width: "100%", maxWidth: 420 },
  tuile: { background: "#fff", border: "1px solid #D8E3EE", borderRadius: 12, padding: "12px 14px" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 },
  h3: { fontSize: 15, margin: "18px 0 8px" },
  lab: { display: "grid", gap: 4, fontSize: 12, fontWeight: 700, margin: "10px 0" },
};
