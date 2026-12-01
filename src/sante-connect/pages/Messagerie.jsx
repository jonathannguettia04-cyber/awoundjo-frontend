import { useState } from "react";
import { heure } from "../lib/images";

// Fil de messages d'un rendez-vous. moi = "ABONNE" ou "MEDECIN".
export default function Messagerie({ messages, moi, ouvert, envoyer }) {
  const [t, setT] = useState(""); const [erreur, setErreur] = useState(""); const [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); if (!t.trim()) return; setErreur(""); setBusy(true);
    try { await envoyer(t.trim()); setT(""); } catch (x) { setErreur(x.message); } finally { setBusy(false); }
  }
  return (
    <div>
      <h3>Messagerie sécurisée</h3>
      {!messages.length && <p className="aide-petit">Aucun message.</p>}
      <ul className="fil">{messages.map((m) => (
        <li key={m.id} className={m.auteur === moi ? "moi" : "autre"}><span>{m.texte}</span><small>{heure(m.created_at)}</small></li>))}</ul>
      {ouvert ? (
        <form onSubmit={go} className="msg-form">
          <input value={t} onChange={(e) => setT(e.target.value)} placeholder="Votre message" maxLength={1500} aria-label="Votre message" />
          <button className="btn btn-sm" disabled={busy}>Envoyer</button>
        </form>
      ) : <p className="aide-petit">La messagerie est ouverte pour un rendez-vous confirmé ou terminé depuis moins de 14 jours.</p>}
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
    </div>
  );
}
