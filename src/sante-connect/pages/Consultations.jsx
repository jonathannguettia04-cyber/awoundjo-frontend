import { useCallback, useEffect, useState } from "react";
import { getSpecialites, getMedecins, getCreneaux, demanderRdv, getMesRdv, getRdv, annulerRdv, messageRdv } from "../lib/api";
import { reduireImage, heure, heureSeule, jourLong, STATUT_RDV } from "../lib/images";
import Messagerie from "./Messagerie.jsx";

function Nouveau({ fini, annuler }) {
  const [specs, setSpecs] = useState([]); const [spec, setSpec] = useState(null);
  const [meds, setMeds] = useState(null); const [med, setMed] = useState(null);
  const [slots, setSlots] = useState(null); const [slot, setSlot] = useState(null);
  const [mode, setMode] = useState("VIDEO"); const [symptomes, setSymptomes] = useState(""); const [docs, setDocs] = useState([]);
  const [erreur, setErreur] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { getSpecialites().then((r) => setSpecs(r.specialites)).catch((e) => setErreur(e.message)); }, []);
  useEffect(() => { if (spec) { setMeds(null); setMed(null); getMedecins(spec.id).then((r) => setMeds(r.medecins)).catch((e) => setErreur(e.message)); } }, [spec]);
  useEffect(() => { if (med) { setSlots(null); setSlot(null); getCreneaux(med.id).then((r) => setSlots(r.creneaux)).catch((e) => setErreur(e.message)); } }, [med]);

  const parJour = (slots || []).reduce((a, s) => { const k = s.debut.slice(0, 10); (a[k] = a[k] || []).push(s); return a; }, {});
  async function ajouterDoc(e) {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    try { setErreur(""); const data = await reduireImage(f); setDocs((d) => [...d, { nom: f.name.slice(0, 60), data }].slice(0, 2)); } catch (x) { setErreur(x.message); }
  }
  async function envoyer(e) {
    e.preventDefault(); setErreur(""); setBusy(true);
    try { await demanderRdv({ medecin_id: med.id, debut: slot.debut, mode, symptomes, documents: docs }); fini(); }
    catch (x) { setErreur(x.message); setBusy(false); }
  }
  return (
    <div>
      <button className="lien-btn" onClick={annuler}>← Retour à mes consultations</button>
      <h2 style={{ marginTop: 12 }}>Nouvelle téléconsultation</h2>
      <h3>1. Spécialité</h3>
      <div className="choix">{specs.map((s) => (<button key={s.id} type="button" aria-pressed={spec?.id === s.id} onClick={() => setSpec(s)}>{s.nom}{s.tarif_abonne ? <small> · {fcfa(s.tarif_abonne)}</small> : null}</button>))}</div>
      {spec && (<><h3 style={{ marginTop: 22 }}>2. Médecin</h3>
        {!meds && <p>Chargement…</p>}
        {meds && !meds.length && <p className="info">Aucun médecin disponible dans cette spécialité pour le moment.</p>}
        <div className="medecins">{(meds || []).map((m) => (
          <button key={m.id} type="button" className="carte-med" aria-pressed={med?.id === m.id} onClick={() => setMed(m)}>
            <b>Dr {m.prenoms} {m.nom}</b><span>{m.specialite}</span>{m.tarif_abonne ? <small><b>{fcfa(m.tarif_abonne)}</b> au lieu de {fcfa(m.tarif_normal)}</small> : null}{m.presentation && <small>{m.presentation}</small>}</button>))}</div></>)}
      {med && (<><h3 style={{ marginTop: 22 }}>3. Créneau <small className="aide-petit">(heure d'Abidjan)</small></h3>
        {!slots && <p>Chargement…</p>}
        {slots && !slots.length && <p className="info">Ce médecin n'a pas de créneau libre dans les 14 prochains jours.</p>}
        {Object.entries(parJour).map(([k, list]) => (
          <div key={k} className="jour-creneaux"><b>{jourLong(list[0].debut)}</b>
            <div className="choix">{list.map((s) => (<button key={s.debut} type="button" aria-pressed={slot?.debut === s.debut} onClick={() => setSlot(s)}>{heureSeule(s.debut)}</button>))}</div></div>))}</>)}
      {slot && (
        <form onSubmit={envoyer} className="formulaire" noValidate>
          <h3>4. Votre demande</h3>
          <div className="champ"><span>Type de consultation</span>
            <div className="choix">{[["VIDEO", "Vidéo"], ["AUDIO", "Audio seul"]].map(([id, lb]) => (<button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>{lb}</button>))}</div></div>
          <label className="champ"><span>Décrivez vos symptômes</span><textarea required rows={4} value={symptomes} onChange={(e) => setSymptomes(e.target.value)} maxLength={2000} placeholder="Depuis quand, où, intensité, traitements déjà pris…" /></label>
          <div className="champ"><span>Documents médicaux (facultatif, 2 photos maximum)</span>
            <input type="file" accept="image/*" onChange={ajouterDoc} disabled={docs.length >= 2} />
            {docs.map((d, i) => <small key={i}>{d.nom} <button type="button" className="lien-btn" onClick={() => setDocs(docs.filter((_, j) => j !== i))}>retirer</button></small>)}</div>
          <p className="aide-petit">Cette consultation ne remplace pas une visite physique. En cas d'urgence vitale, rendez-vous immédiatement dans un service d'urgence.</p>
          {erreur && <p className="erreur" role="alert">{erreur}</p>}
          <button className="btn btn-lg bloc" disabled={busy}>{busy ? "Envoi…" : `Demander ce rendez-vous (${heure(slot.debut)})`}</button>
        </form>)}
      {!slot && erreur && <p className="erreur" role="alert">{erreur}</p>}
    </div>
  );
}

function Detail({ id, retour }) {
  const [d, setD] = useState(null); const [erreur, setErreur] = useState("");
  const charger = useCallback(() => getRdv(id).then(setD).catch((e) => setErreur(e.message)), [id]);
  useEffect(() => { charger(); const t = setInterval(charger, 20000); return () => clearInterval(t); }, [charger]);
  async function annuler() { if (!window.confirm("Annuler ce rendez-vous ?")) return; try { await annulerRdv(id); charger(); } catch (x) { setErreur(x.message); } }
  if (!d) return <div><button className="lien-btn" onClick={retour}>← Retour</button>{erreur ? <p className="erreur">{erreur}</p> : <p>Chargement…</p>}</div>;
  const cr = d.compte_rendu, o = d.ordonnance;
  return (
    <div>
      <button className="lien-btn" onClick={retour}>← Retour à mes consultations</button>
      <h2 style={{ marginTop: 12 }}>{d.medecin}</h2>
      <p><span className="pastille">{STATUT_RDV[d.statut]}</span> · {d.specialite} · {heure(d.debut)} · {d.mode === "AUDIO" ? "Audio" : "Vidéo"}</p>
      {d.statut === "REFUSE" && <p className="erreur">Non retenu : {d.motif_refus}. Vous pouvez demander un autre créneau.</p>}
      {d.statut === "DEMANDE" && <p className="info">Le médecin doit confirmer ce créneau. Vous serez prévenu dans vos notifications.</p>}
      {d.statut === "CONFIRME" && (d.lien_visio
        ? <a className="btn btn-lg bloc" href={d.lien_visio} target="_blank" rel="noopener noreferrer">Rejoindre la consultation</a>
        : <p className="info">Le lien de la consultation apparaît 15 minutes avant l'heure du rendez-vous.</p>)}
      <h3 style={{ marginTop: 20 }}>Mes symptômes</h3><p>{d.symptomes}</p>
      {cr && (<div className="cr">
        {cr.urgence && <p className="erreur">Votre médecin vous demande de vous rendre en urgence dans un service de santé.</p>}
        {!cr.urgence && cr.orientation_physique && <p className="info">Votre médecin recommande une consultation en présentiel.</p>}
        <h3>Compte rendu du médecin</h3><p style={{ whiteSpace: "pre-wrap" }}>{cr.contenu}</p></div>)}
      {o && (<div className="recu-ordo"><h3>Ordonnance {o.numero}</h3>
        <ul>{o.lignes.map((l, i) => <li key={i}><b>{l.medicament}</b> — {l.posologie}{l.duree ? ` — ${l.duree}` : ""}</li>)}</ul>
        <p className="aide-petit">Valable jusqu'au {new Date(o.expire_le).toISOString().slice(0, 10).split("-").reverse().join("/")}. À présenter dans une pharmacie partenaire.</p>
        <button className="btn btn-sm noprint" onClick={() => window.print()}>Imprimer l'ordonnance</button></div>)}
      <Messagerie messages={d.messages} moi="ABONNE" ouvert={["CONFIRME", "TERMINE"].includes(d.statut)} envoyer={async (t) => { await messageRdv(id, t); await charger(); }} />
      {["DEMANDE", "CONFIRME"].includes(d.statut) && new Date(d.debut) > new Date() && <button className="btn btn-sm btn-clair" style={{ marginTop: 18 }} onClick={annuler}>Annuler ce rendez-vous</button>}
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
    </div>
  );
}

const fcfa = (n) => `${Number(n).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ")} F`;
export default function Consultations({ actif }) {
  const [vue, setVue] = useState({ page: "liste" }); const [liste, setListe] = useState(null); const [erreur, setErreur] = useState("");
  const charger = useCallback(() => getMesRdv().then((r) => setListe(r.rdv)).catch((e) => setErreur(e.message)), []);
  useEffect(() => { if (vue.page === "liste") charger(); }, [vue.page, charger]);
  if (vue.page === "nouveau") return <Nouveau fini={() => setVue({ page: "liste" })} annuler={() => setVue({ page: "liste" })} />;
  if (vue.page === "detail") return <Detail id={vue.id} retour={() => setVue({ page: "liste" })} />;
  return (
    <div>
      {actif
        ? <button className="btn btn-lg bloc" onClick={() => setVue({ page: "nouveau" })}>Demander une téléconsultation</button>
        : <p className="info">La téléconsultation est ouverte dès que votre couverture est active (après le premier versement de 17 500 FCFA).</p>}
      <h3 style={{ marginTop: 24 }}>Mes consultations</h3>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      {liste && !liste.length && <p>Aucune consultation pour le moment.</p>}
      <ul className="demandes">{(liste || []).map((r) => (
        <li key={r.id}><button className="ligne-rdv" onClick={() => setVue({ page: "detail", id: r.id })}>
          <div><b>Dr {r.medecin_prenoms} {r.medecin_nom}</b><small>{r.specialite} · {heure(r.debut)}</small></div>
          <span className="pastille">{STATUT_RDV[r.statut]}{r.ordonnance ? " · ordonnance" : ""}</span></button></li>))}</ul>
    </div>
  );
}
