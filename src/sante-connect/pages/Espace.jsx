import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getMoi, payer, lireNotifs, getRecu, getReclamations, envoyerReclamation, changerMdp, deconnecter, jeton } from "../lib/api";
import { fcfa, jour, p } from "../lib/config";
import CarteNumerique from "./CarteNumerique.jsx";
import Consultations from "./Consultations.jsx";

const METHODES = [["orange", "Orange Money"], ["wave", "Wave"], ["mtn", "MTN MoMo"], ["moov", "Moov Money"]];
const TYPES = { ADHESION: "Frais d'adhésion", VERSEMENT_1: "Premier versement", VERSEMENT_2: "Second versement" };
const CATS = [["PAIEMENT", "Un paiement"], ["COUVERTURE", "Ma couverture"], ["COMPTE", "Mon compte"], ["ASSISTANCE", "Besoin d'aide"], ["AUTRE", "Autre"]];
const STATUT_R = { OUVERTE: "Reçue", EN_COURS: "En cours", RESOLUE: "Traitée" };
const ONGLETS = [["accueil", "Accueil"], ["carte", "Ma carte"], ["consult", "Consultations"], ["paiements", "Paiements"], ["assistance", "Assistance"], ["notifs", "Notifications"], ["profil", "Profil"]];

function Statuts({ a }) {
  const actif = a.statut_medical === "ACTIF";
  return (
    <div className="duo-statut">
      <div className="statut fin"><span>Situation financière</span><b>{a.libelle_financier}</b><em>Payé {fcfa(a.total_confirme)} sur {fcfa(a.prix_total)} · reste {fcfa(a.reste)}</em></div>
      <div className={`statut med ${actif ? "on" : ""}`}><span>Couverture médicale</span><b>{a.libelle_medical}</b>
        <em>{a.date_debut ? `Du ${jour(a.date_debut)} au ${jour(a.date_fin)}` : "Démarre à la confirmation du premier versement de 17 500 FCFA"}</em></div>
    </div>
  );
}

function Paiements({ d, recharger }) {
  const [methode, setMethode] = useState("orange"); const [busy, setBusy] = useState(false);
  const [erreur, setErreur] = useState(""); const [recu, setRecu] = useState(null);
  const a = d.abonnement;
  async function payerEtape(id) {
    setErreur(""); setBusy(true);
    try { const r = await payer({ numero: d.profil.numero, telephone: d.profil.telephone, paiement_id: id, methode }); window.location.href = r.redirect_url; }
    catch (x) { setErreur(x.message); setBusy(false); }
  }
  async function voirRecu(id) { setErreur(""); try { setRecu(await getRecu(id)); } catch (x) { setErreur(x.message); } }
  return (
    <div>
      <Statuts a={a} />
      <ul className="paiements">
        {a.paiements.map((p) => (
          <li key={p.id}>
            <div><b>{TYPES[p.type]}</b> — {fcfa(p.montant)}<small>Avant le {jour(p.echeance)}</small></div>
            {p.statut === "CONFIRME"
              ? <span><span className="pastille ok">Confirmé le {jour(p.confirme_le)}</span> <button className="btn btn-sm btn-clair" onClick={() => voirRecu(p.id)}>Reçu</button></span>
              : <button className="btn btn-sm" disabled={busy} onClick={() => payerEtape(p.id)}>Payer</button>}
          </li>
        ))}
      </ul>
      {a.paiements.some((p) => p.statut !== "CONFIRME") && (
        <div className="champ"><span>Payer avec</span>
          <div className="choix">{METHODES.map(([id, lb]) => (<button key={id} type="button" aria-pressed={methode === id} onClick={() => setMethode(id)}>{lb}</button>))}</div>
        </div>
      )}
      <p className="aide-petit">Un paiement est comptabilisé uniquement après confirmation par l'opérateur ou par un agent habilité.</p>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      {recu && (
        <div className="recu" role="dialog" aria-label="Reçu de paiement">
          <h3>Reçu de paiement</h3>
          <p className="recu-n">{recu.numero_recu}</p>
          <dl>
            <dt>Abonné</dt><dd>{recu.abonne} ({recu.numero_abonne})</dd>
            <dt>Objet</dt><dd>{recu.libelle}</dd>
            <dt>Montant</dt><dd><b>{fcfa(recu.montant)}</b></dd>
            <dt>Mode</dt><dd>{recu.mode || "—"}</dd>
            {recu.reference && <><dt>Référence</dt><dd>{recu.reference}</dd></>}
            <dt>Confirmé le</dt><dd>{new Date(recu.confirme_le).toLocaleString("fr-FR")}</dd>
          </dl>
          <div className="recu-actions noprint"><button className="btn btn-sm" onClick={() => window.print()}>Imprimer / enregistrer en PDF</button> <button className="btn btn-sm btn-clair" onClick={() => setRecu(null)}>Fermer</button></div>
        </div>
      )}
    </div>
  );
}

function Assistance() {
  const [liste, setListe] = useState(null); const [f, setF] = useState({ categorie: "PAIEMENT", objet: "", message: "" });
  const [erreur, setErreur] = useState(""); const [info, setInfo] = useState(""); const [busy, setBusy] = useState(false);
  const charger = useCallback(() => getReclamations().then((r) => setListe(r.reclamations)).catch((x) => setErreur(x.message)), []);
  useEffect(() => { charger(); }, [charger]);
  async function envoyer(e) {
    e.preventDefault(); setErreur(""); setInfo(""); setBusy(true);
    try { await envoyerReclamation(f); setF({ ...f, objet: "", message: "" }); setInfo("Votre demande est enregistrée."); await charger(); }
    catch (x) { setErreur(x.message); } finally { setBusy(false); }
  }
  return (
    <div>
      <form onSubmit={envoyer} className="formulaire" noValidate>
        <div className="champ"><span>Votre demande concerne</span>
          <div className="choix">{CATS.map(([id, lb]) => (<button key={id} type="button" aria-pressed={f.categorie === id} onClick={() => setF({ ...f, categorie: id })}>{lb}</button>))}</div></div>
        <label className="champ"><span>Objet</span><input required value={f.objet} onChange={(e) => setF({ ...f, objet: e.target.value })} maxLength={120} /></label>
        <label className="champ"><span>Votre message</span><textarea required rows={4} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} maxLength={2000} /></label>
        {erreur && <p className="erreur" role="alert">{erreur}</p>}{info && <p className="info">{info}</p>}
        <button className="btn" disabled={busy}>{busy ? "Envoi…" : "Envoyer ma demande"}</button>
      </form>
      <h3 style={{ marginTop: 28 }}>Mes demandes</h3>
      {liste && !liste.length && <p>Aucune demande pour le moment.</p>}
      <ul className="demandes">{(liste || []).map((r) => (
        <li key={r.id}><div className="dem-t"><b>{r.objet}</b> <span className="pastille">{STATUT_R[r.statut]}</span></div>
          <small>{jour(r.created_at)}</small><p>{r.message}</p>
          {r.reponse && <p className="reponse"><b>Réponse :</b> {r.reponse}</p>}</li>))}</ul>
    </div>
  );
}

function Profil({ d }) {
  const p = d.profil; const [f, setF] = useState({ ancien: "", nouveau: "" }); const [erreur, setErreur] = useState(""); const [info, setInfo] = useState("");
  async function changer(e) {
    e.preventDefault(); setErreur(""); setInfo("");
    try { await changerMdp(f.ancien, f.nouveau); setInfo("Mot de passe modifié."); setF({ ancien: "", nouveau: "" }); } catch (x) { setErreur(x.message); }
  }
  return (
    <div>
      <div className="profil-tete">{p.photo ? <img src={p.photo} alt="" width="88" height="88" /> : <div className="photo-vide" aria-hidden="true" />}
        <div><h3>{p.prenoms} {p.nom}</h3><span className="num">{p.numero}</span></div></div>
      <dl className="profil">
        <dt>Date de naissance</dt><dd>{jour(p.date_naissance)}</dd>
        <dt>Téléphone</dt><dd>{p.telephone}</dd>
        <dt>E-mail</dt><dd>{p.email || "—"}</dd>
        <dt>Adresse</dt><dd>{[p.quartier, p.commune, p.ville].filter(Boolean).join(", ")}</dd>
        <dt>En cas d'urgence</dt><dd>{p.urgence_nom} — {p.urgence_telephone}{p.urgence_lien ? ` (${p.urgence_lien})` : ""}</dd>
        <dt>Inscrit le</dt><dd>{jour(p.inscrit_le)}</dd>
      </dl>
      <p className="aide-petit">Pour corriger une information, envoyez une demande dans « Assistance ».</p>
      <h3 style={{ marginTop: 24 }}>Changer mon mot de passe</h3>
      <form onSubmit={changer} className="formulaire recherche" noValidate>
        <label className="champ"><span>Ancien</span><input type="password" required value={f.ancien} onChange={(e) => setF({ ...f, ancien: e.target.value })} autoComplete="current-password" /></label>
        <label className="champ"><span>Nouveau</span><input type="password" required value={f.nouveau} onChange={(e) => setF({ ...f, nouveau: e.target.value })} autoComplete="new-password" /></label>
        <button className="btn">Modifier</button>
      </form>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}{info && <p className="info">{info}</p>}
    </div>
  );
}

export default function Espace() {
  const nav = useNavigate();
  const [d, setD] = useState(null); const [onglet, setOnglet] = useState("accueil"); const [erreur, setErreur] = useState("");
  const charger = useCallback(() => getMoi().then(setD).catch((e) => { if (e.expire) nav(p("/connexion")); else setErreur(e.message); }), [nav]);
  useEffect(() => { if (!jeton()) { nav(p("/connexion")); return; } charger(); }, [charger, nav]);

  async function ouvrirNotifs() { setOnglet("notifs"); if (d?.non_lues) { try { await lireNotifs(); } catch {} setD({ ...d, non_lues: 0 }); } }
  if (erreur) return <section className="sec"><div className="wrap etroit"><p className="erreur" role="alert">{erreur}</p></div></section>;
  if (!d) return <section className="sec"><div className="wrap etroit"><p>Chargement…</p></div></section>;
  const a = d.abonnement;

  return (
    <section className="sec"><div className="wrap moyen">
      <div className="espace-tete">
        <div><h1>Bonjour {d.profil.prenoms}</h1><p className="lede" style={{ margin: 0 }}>Abonné {d.profil.numero}</p></div>
        <button className="btn btn-sm btn-clair" onClick={() => { deconnecter(); nav(p("/")); }}>Me déconnecter</button>
      </div>
      <div className="espace-grid">
      <nav className="onglets noprint" aria-label="Mon espace">
        {ONGLETS.map(([id, lb]) => (
          <button key={id} aria-current={onglet === id ? "page" : undefined} onClick={() => (id === "notifs" ? ouvrirNotifs() : setOnglet(id))}>
            {lb}{id === "notifs" && d.non_lues > 0 && <span className="bulle">{d.non_lues}</span>}
          </button>))}
      </nav>

      <div className="espace-contenu">
      {onglet === "accueil" && (<div>
        <Statuts a={a} />
        {d.alertes.map((x, i) => <p key={i} className={x.niveau === "retard" ? "erreur" : "info"}>{x.texte}</p>)}
        <div className="actions-rapides">
          <button className="btn" onClick={() => setOnglet("carte")}>Voir ma carte</button>
          <button className="btn btn-clair" onClick={() => setOnglet("consult")}>Consulter un médecin</button>
          <button className="btn btn-clair" onClick={() => setOnglet("paiements")}>Payer / mes reçus</button>
        </div>
        <p className="aide-petit" style={{ marginTop: 22 }}>Pharmacies partenaires et achat de médicaments à -50 % : bientôt dans votre espace.</p>
      </div>)}
      {onglet === "carte" && <CarteNumerique />}
      {onglet === "consult" && <Consultations actif={a.statut_medical === "ACTIF"} />}
      {onglet === "paiements" && <Paiements d={d} recharger={charger} />}
      {onglet === "assistance" && <Assistance />}
      {onglet === "notifs" && (d.notifications.length
        ? <ul className="demandes">{d.notifications.map((n) => <li key={n.id}><div className="dem-t"><b>{n.titre}</b></div><small>{jour(n.created_at)}</small><p>{n.message}</p></li>)}</ul>
        : <p>Aucune notification.</p>)}
      {onglet === "profil" && <Profil d={d} />}
      </div>
      </div>
    </div></section>
  );
}
