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

export default function AdminSanteConnect() {
  const { token } = useAuth();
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
      <p style={s.sub}>Abonnement annuel de 41 000 F. La couverture démarre à la confirmation du premier versement de 17 500 F. Un paiement ne se confirme ici qu'avec une preuve vérifiée ; les paiements Jeko se confirment automatiquement.</p>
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
  lab: { display: "grid", gap: 4, fontSize: 12, fontWeight: 700, margin: "10px 0" },
};
