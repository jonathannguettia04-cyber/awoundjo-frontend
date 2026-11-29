// src/pages/AdminGestionnaires.jsx
// Contrats gestionnaire maladie (Novelia / Vitalis) : demandes à valider, contrats actifs.
//   GET  /api/gestionnaires/admin?status=&gestionnaire=
//   PUT  /api/gestionnaires/admin/:id/validate | reject | end
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000";
const fcfa = (n) => new Intl.NumberFormat("fr-FR").format(n || 0) + " F";
const STATUTS = [
  ["PENDING", "À valider"], ["ACTIVE", "Actifs"], ["REJECTED", "Refusés"], ["ENDED", "Terminés"], ["", "Tous"],
];
const COLORS = { PENDING: "#B7791F", ACTIVE: "#00793F", REJECTED: "#B42318", ENDED: "#64748B", SUSPENDED: "#64748B" };

export default function AdminGestionnaires() {
  const { token } = useAuth();
  const [status, setStatus] = useState("PENDING");
  const [gest, setGest] = useState("");
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [modal, setModal] = useState(null); // { contrat, form }

  const call = useCallback(async (path, options = {}) => {
    const r = await fetch(`${API}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d?.error || d?.message || "Erreur serveur"); e.status = r.status; throw e; }
    return d;
  }, [token]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ status, gestionnaire: gest, limit: 100 });
      const d = await call(`/api/gestionnaires/admin?${q}`);
      setRows(d.data?.contrats || []);
      setCounts(d.data?.counts || {});
    } catch (e) { setMsg({ ko: true, t: e.message }); }
    finally { setLoading(false); }
  }, [call, status, gest]);
  useEffect(() => { load(); }, [load]);

  async function act(path, body) {
    setMsg(null);
    try {
      await call(path, { method: "PUT", body: JSON.stringify(body || {}) });
      setMsg({ t: "Enregistré." }); setModal(null); load();
    } catch (e) {
      if (e.status === 409 && /force/.test(e.message) && window.confirm(`${e.message}\n\nValider quand même ?`)) {
        return act(path, { ...body, force: true });
      }
      setMsg({ ko: true, t: e.message });
    }
  }

  const openValidate = (c) => setModal({ contrat: c, form: { numero_gestionnaire: "", start_date: "", prime_total: "", notes: "" } });

  return (
    <div style={s.page}>
      <h1 style={s.h1}>Gestionnaires maladie</h1>
      <p style={s.sub}>Demandes de passage de la Formule Basique vers Novelia ou Vitalis. Un adhérent reste en Basique tant que son contrat n'est pas actif et commencé.</p>

      <div style={s.bar}>
        {STATUTS.map(([id, lb]) => (
          <button key={id || "all"} onClick={() => setStatus(id)} style={{ ...s.tab, ...(status === id ? s.tabOn : null) }}>
            {lb}{id && counts[id] != null ? ` (${counts[id]})` : ""}
          </button>
        ))}
        <select value={gest} onChange={(e) => setGest(e.target.value)} style={s.select}>
          <option value="">Tous gestionnaires</option><option value="NOVELIA">Novelia</option><option value="VITALIS">Vitalis</option>
        </select>
      </div>

      {msg && <div style={{ ...s.msg, ...(msg.ko ? s.ko : s.ok) }}>{msg.t}</div>}
      {loading && <p style={s.muted}>Chargement…</p>}
      {!loading && rows.length === 0 && <p style={s.muted}>Aucun contrat dans cette vue.</p>}

      <div style={{ display: "grid", gap: 10 }}>
        {rows.map((c) => (
          <div key={c.id} style={s.card}>
            <div style={s.top}>
              <div>
                <b>{c.client_name || "—"}</b> <span style={s.muted}>{c.mutual_number || ""} · {c.client_phone || ""}</span>
                <div style={{ fontSize: 14, marginTop: 2 }}>{c.gestionnaire} · {c.formule} · {c.composition}</div>
              </div>
              <span style={{ ...s.badge, color: COLORS[c.status], borderColor: COLORS[c.status] }}>{c.status}</span>
            </div>
            <div style={s.meta}>
              Réservation : {c.reservation_paid_at ? `payée le ${String(c.reservation_paid_at).slice(0, 10)} (${fcfa(c.reservation_amount)})` : "non payée"}
              {c.numero_gestionnaire ? ` · Contrat ${c.numero_gestionnaire}` : ""}
              {c.start_date ? ` · Début ${String(c.start_date).slice(0, 10)}` : ""}
              {c.prime_total ? ` · Prime ${fcfa(c.prime_total)}` : ""}
            </div>
            {c.notes && <div style={s.meta}>Note : {c.notes}</div>}
            <div style={s.actions}>
              {c.status === "PENDING" && <>
                <button style={s.btn} onClick={() => openValidate(c)}>Valider</button>
                <button style={s.btnLine} onClick={() => { const n = window.prompt("Motif du refus (visible par l'adhérent) :"); if (n !== null) act(`/api/gestionnaires/admin/${c.id}/reject`, { notes: n }); }}>Refuser</button>
              </>}
              {c.status === "ACTIVE" && (
                <button style={s.btnLine} onClick={() => { if (window.confirm("Mettre fin à ce contrat ? L'adhérent repasse en Basique.")) act(`/api/gestionnaires/admin/${c.id}/end`, {}); }}>Mettre fin</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div style={s.overlay} onClick={() => setModal(null)}>
          <div style={s.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Valider le contrat</h2>
            <p style={s.muted}>{modal.contrat.client_name} — {modal.contrat.gestionnaire} {modal.contrat.formule}</p>
            {[["numero_gestionnaire", "N° de contrat chez le gestionnaire", "text"],
              ["start_date", "Début de couverture (vide = aujourd'hui)", "date"],
              ["prime_total", "Prime annuelle (F)", "number"],
              ["notes", "Note interne", "text"]].map(([k, lb, type]) => (
              <label key={k} style={s.lab}>{lb}
                <input style={s.input} type={type} value={modal.form[k]}
                  onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, [k]: e.target.value } }))} />
              </label>
            ))}
            <div style={s.actions}>
              <button style={s.btn} onClick={() => act(`/api/gestionnaires/admin/${modal.contrat.id}/validate`, modal.form)}>Valider</button>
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
  sub: { fontSize: 14, color: "#46607A", margin: "0 0 18px", lineHeight: 1.6 },
  muted: { fontSize: 13, color: "#64748B" },
  bar: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14, alignItems: "center" },
  tab: { font: "inherit", fontSize: 13, fontWeight: 700, padding: "8px 14px", borderRadius: 99, border: "1.5px solid #D8E3EE", background: "#fff", color: "#46607A", cursor: "pointer" },
  tabOn: { background: "#01417E", borderColor: "#01417E", color: "#fff" },
  select: { font: "inherit", fontSize: 13, padding: "8px 10px", borderRadius: 10, border: "1.5px solid #D8E3EE" },
  msg: { borderRadius: 10, padding: "10px 14px", fontSize: 13.5, fontWeight: 600, marginBottom: 12 },
  ok: { background: "#E5F6EE", color: "#00593A" }, ko: { background: "#FDECEA", color: "#8A1C12" },
  card: { background: "#fff", border: "1px solid #D8E3EE", borderRadius: 14, padding: "14px 16px" },
  top: { display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" },
  badge: { fontSize: 11, fontWeight: 800, padding: "3px 9px", borderRadius: 99, border: "1.5px solid" },
  meta: { fontSize: 13, color: "#46607A", marginTop: 6 },
  actions: { display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" },
  btn: { font: "inherit", fontWeight: 700, fontSize: 13, padding: "9px 16px", borderRadius: 10, border: "none", background: "#01417E", color: "#fff", cursor: "pointer" },
  btnLine: { font: "inherit", fontWeight: 700, fontSize: 13, padding: "9px 16px", borderRadius: 10, border: "1.5px solid #01417E", background: "#fff", color: "#01417E", cursor: "pointer" },
  overlay: { position: "fixed", inset: 0, background: "rgba(6,34,63,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 1000 },
  modal: { background: "#fff", borderRadius: 16, padding: 22, width: "100%", maxWidth: 420 },
  lab: { display: "grid", gap: 4, fontSize: 12, fontWeight: 700, margin: "10px 0" },
  input: { font: "inherit", fontWeight: 500, fontSize: 14, padding: "10px 12px", borderRadius: 10, border: "1.5px solid #D8E3EE" },
};
