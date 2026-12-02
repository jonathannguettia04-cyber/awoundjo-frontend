import { p } from "../lib/config";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { medMoi, medSetDispos, medListeRdv, medRdv, medRepondre, medMessage, medCompteRendu, deconnecterMed, jetonMed } from "../lib/api";
import { heure, STATUT_RDV } from "../lib/images";
import Messagerie from "./Messagerie.jsx";

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

function Dispos({ initial, recharger }) {
  const [l, setL] = useState(initial.map((x) => ({ ...x }))); const [erreur, setErreur] = useState(""); const [info, setInfo] = useState("");
  const maj = (i, k, v) => setL(l.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  async function enregistrer() {
    setErreur(""); setInfo("");
    try { await medSetDispos(l.map((x) => ({ ...x, jour: Number(x.jour), duree_min: Number(x.duree_min) }))); setInfo("Disponibilités enregistrées."); recharger(); } catch (x) { setErreur(x.message); }
  }
  return (
    <div>
      <p className="aide-petit">Vos plages se répètent chaque semaine (heure d'Abidjan). Les abonnés réservent des créneaux dans ces plages, à 14 jours maximum.</p>
      <div className="dispos-grille">
        {JOURS.map((nom, k) => (
          <div key={nom} className="jour-carte">
            <h4>{nom}</h4>
            {l.map((x, i) => Number(x.jour) !== k + 1 ? null : (
              <div key={i} className="plage">
                <div className="horaires">
                  <input type="time" value={x.debut} onChange={(e) => maj(i, "debut", e.target.value)} aria-label={`${nom} début`} />
                  <input type="time" value={x.fin} onChange={(e) => maj(i, "fin", e.target.value)} aria-label={`${nom} fin`} />
                </div>
                <select value={x.duree_min} onChange={(e) => maj(i, "duree_min", e.target.value)} aria-label={`${nom} durée d'une consultation`}>{[15, 20, 30, 45, 60].map((d) => <option key={d} value={d}>{d} min par consultation</option>)}</select>
                <button type="button" className="lien-btn" onClick={() => setL(l.filter((_, j) => j !== i))}>Retirer cette plage</button>
              </div>))}
            <button type="button" className="btn btn-sm btn-clair" onClick={() => setL([...l, { jour: k + 1, debut: "08:00", fin: "12:00", duree_min: 30 }])}>Ajouter une plage</button>
          </div>))}
      </div>
      <div className="barre-actions"><button className="btn" onClick={enregistrer}>Enregistrer mes disponibilités</button></div>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}{info && <p className="info">{info}</p>}
    </div>
  );
}

function Dossier({ id, retour }) {
  const [d, setD] = useState(null); const [erreur, setErreur] = useState(""); const [motif, setMotif] = useState("");
  const [cr, setCr] = useState({ contenu: "", urgence: false, orientation_physique: false, ordonnance: [] }); const [busy, setBusy] = useState(false);
  const charger = useCallback(() => medRdv(id).then(setD).catch((e) => setErreur(e.message)), [id]);
  useEffect(() => { charger(); const t = setInterval(charger, 20000); return () => clearInterval(t); }, [charger]);
  async function repondre(action) { setErreur(""); try { await medRepondre(id, { action, motif }); charger(); } catch (x) { setErreur(x.message); } }
  async function terminer(e) {
    e.preventDefault(); setErreur(""); setBusy(true);
    try { await medCompteRendu(id, cr); await charger(); } catch (x) { setErreur(x.message); } finally { setBusy(false); }
  }
  const lig = (i, k, v) => setCr({ ...cr, ordonnance: cr.ordonnance.map((x, j) => (j === i ? { ...x, [k]: v } : x)) });
  if (!d) return <div><button className="lien-btn retour-mobile" onClick={retour}>← Retour</button>{erreur ? <p className="erreur">{erreur}</p> : <p>Chargement…</p>}</div>;
  return (
    <div>
      <button className="lien-btn retour-mobile" onClick={retour}>← Retour à l'agenda</button>
      <h2>{d.patient.prenoms} {d.patient.nom}</h2>
      <p><span className="pastille">{STATUT_RDV[d.statut]}</span> · {d.patient.age} ans{d.patient.sexe ? ` · ${d.patient.sexe === "F" ? "femme" : "homme"}` : ""} · {heure(d.debut)} · {d.mode === "AUDIO" ? "Audio" : "Vidéo"}</p>
      <h3>Symptômes décrits</h3><p style={{ whiteSpace: "pre-wrap" }}>{d.symptomes}</p>
      {d.documents.length > 0 && <><h3>Documents du patient</h3><div className="docs">{d.documents.map((x) => <a key={x.id} href={x.data} target="_blank" rel="noopener noreferrer"><img src={x.data} alt={x.nom} /></a>)}</div></>}

      {d.statut === "DEMANDE" && (<div className="formulaire">
        <button className="btn bloc" onClick={() => repondre("accepter")}>Accepter ce rendez-vous</button>
        <label className="champ" style={{ marginTop: 14 }}><span>Motif en cas de refus</span><input value={motif} onChange={(e) => setMotif(e.target.value)} /></label>
        <button className="btn btn-clair" onClick={() => repondre("refuser")}>Refuser</button></div>)}

      {d.statut === "CONFIRME" && (<>
        {d.lien_visio ? <a className="btn btn-lg bloc" href={d.lien_visio} target="_blank" rel="noopener noreferrer">Démarrer la consultation</a>
          : <p className="info">Le lien de la consultation apparaît 15 minutes avant l'heure du rendez-vous.</p>}
        <form onSubmit={terminer} className="formulaire" style={{ marginTop: 22 }} noValidate>
          <h3>Compte rendu</h3>
          <label className="champ"><span>Compte rendu de la consultation</span><textarea required rows={6} value={cr.contenu} onChange={(e) => setCr({ ...cr, contenu: e.target.value })} maxLength={6000} /></label>
          <label className="case"><input type="checkbox" checked={cr.orientation_physique} onChange={(e) => setCr({ ...cr, orientation_physique: e.target.checked })} /><span>Orienter vers une consultation physique</span></label>
          <label className="case"><input type="checkbox" checked={cr.urgence} onChange={(e) => setCr({ ...cr, urgence: e.target.checked })} /><span>Signaler une situation nécessitant une prise en charge urgente</span></label>
          <h3>Ordonnance électronique (si médicalement indiquée)</h3>
          {cr.ordonnance.map((l, i) => (<div key={i} className="ordo-ligne">
            <input placeholder="Médicament" value={l.medicament} onChange={(e) => lig(i, "medicament", e.target.value)} aria-label="Médicament" />
            <input placeholder="Posologie" value={l.posologie} onChange={(e) => lig(i, "posologie", e.target.value)} aria-label="Posologie" />
            <input placeholder="Durée" value={l.duree} onChange={(e) => lig(i, "duree", e.target.value)} aria-label="Durée" />
            <button type="button" className="btn btn-sm btn-clair" onClick={() => setCr({ ...cr, ordonnance: cr.ordonnance.filter((_, j) => j !== i) })}>Retirer</button></div>))}
          <button type="button" className="btn btn-sm btn-clair" onClick={() => setCr({ ...cr, ordonnance: [...cr.ordonnance, { medicament: "", posologie: "", duree: "" }] })}>Ajouter un médicament</button>
          <p className="aide-petit">Enregistrer le compte rendu termine la consultation. Il ne pourra plus être modifié.</p>
          <button className="btn bloc" disabled={busy}>{busy ? "Enregistrement…" : "Terminer la consultation"}</button>
        </form></>)}

      {d.compte_rendu && <div className="cr"><h3>Compte rendu enregistré</h3><p style={{ whiteSpace: "pre-wrap" }}>{d.compte_rendu.contenu}</p>
        {d.ordonnance && <p><b>Ordonnance {d.ordonnance.numero}</b> — {d.ordonnance.lignes.map((l) => l.medicament).join(", ")}</p>}</div>}
      {["CONFIRME", "TERMINE"].includes(d.statut) && <Messagerie messages={d.messages} moi="MEDECIN" ouvert envoyer={async (t) => { await medMessage(id, t); await charger(); }} />}
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
    </div>
  );
}

export default function MedecinEspace() {
  const nav = useNavigate();
  const [m, setM] = useState(null); const [rdv, setRdv] = useState([]); const [onglet, setOnglet] = useState("agenda"); const [dossier, setDossier] = useState(null); const [erreur, setErreur] = useState("");
  const charger = useCallback(async () => {
    try { const [a, b] = await Promise.all([medMoi(), medListeRdv()]); setM(a); setRdv(b.rdv); }
    catch (e) { if (e.expire || e.interdit) { deconnecterMed(); nav(p("/medecin")); } else setErreur(e.message); }
  }, [nav]);
  useEffect(() => { if (!jetonMed()) { nav(p("/medecin")); return; } charger(); }, [charger, nav]);
  if (erreur) return <section className="sec"><div className="wrap etroit"><p className="erreur" role="alert">{erreur}</p></div></section>;
  if (!m) return <section className="sec"><div className="wrap etroit"><p>Chargement…</p></div></section>;
  const attente = rdv.filter((r) => r.statut === "DEMANDE").length;
  return (
    <section className="sec"><div className="wrap">
      <div className="espace-tete"><div><h1>Dr {m.profil.prenoms} {m.profil.nom}</h1><p className="lede" style={{ margin: 0 }}>{m.profil.specialite}</p></div>
        <button className="btn btn-sm btn-clair" onClick={() => { deconnecterMed(); nav(p("/")); }}>Me déconnecter</button></div>
      <nav className="onglets" aria-label="Espace médecin">
        {[["agenda", `Agenda${attente ? ` (${attente} à traiter)` : ""}`], ["dispos", "Mes disponibilités"], ["profil", "Profil"]].map(([id, lb]) => (
          <button key={id} aria-current={onglet === id ? "page" : undefined} onClick={() => setOnglet(id)}>{lb}</button>))}
      </nav>
      {onglet === "agenda" && (<>
        {!m.disponibilites.length && <p className="info">Ajoutez vos disponibilités pour que les abonnés puissent réserver.</p>}
        <div className={"med-split" + (dossier ? " ouvert" : "")}>
          <aside className="med-liste" aria-label="Rendez-vous">
            {!rdv.length && <p style={{ padding: "14px 0" }}>Aucun rendez-vous pour le moment.</p>}
            <ul className="demandes">{rdv.map((r) => (
              <li key={r.id} className={r.id === dossier ? "actif" : ""}><button className="ligne-rdv" aria-current={r.id === dossier} onClick={() => setDossier(r.id)}>
                <div><b>{r.patient.prenoms} {r.patient.nom}</b><small>{heure(r.debut)} · {r.mode === "AUDIO" ? "Audio" : "Vidéo"}</small></div>
                <span className="pastille">{STATUT_RDV[r.statut]}</span></button></li>))}</ul>
          </aside>
          <section className="med-detail" aria-live="polite">
            {dossier ? <Dossier key={dossier} id={dossier} retour={() => { setDossier(null); charger(); }} /> : <div className="med-vide"><p>Sélectionnez un rendez-vous<br />pour ouvrir le dossier du patient.</p></div>}
          </section>
        </div></>)}
      {onglet === "dispos" && <Dispos initial={m.disponibilites} recharger={charger} />}
      {onglet === "profil" && (<dl className="profil"><dt>E-mail</dt><dd>{m.profil.email}</dd><dt>Téléphone</dt><dd>{m.profil.telephone}</dd><dt>N° Ordre</dt><dd>{m.profil.numero_ordre}</dd><dt>Présentation</dt><dd>{m.profil.presentation || "—"}</dd></dl>)}
    </div></section>
  );
}
