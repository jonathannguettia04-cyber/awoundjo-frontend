import { p } from "../lib/config";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthShell from "./AuthShell.jsx";
import { getSpecialites, inscrireMedecin, connecterMedecin, garderJetonMed } from "../lib/api";

export default function MedecinAcces() {
  const nav = useNavigate();
  const [mode, setMode] = useState("connexion");
  const [specs, setSpecs] = useState([]);
  const [f, setF] = useState({ nom: "", prenoms: "", telephone: "", email: "", specialite_id: "", numero_ordre: "", presentation: "", mot_de_passe: "", certifie_exercer: false });
  const [erreur, setErreur] = useState(""); const [info, setInfo] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  useEffect(() => { getSpecialites().then((r) => setSpecs(r.specialites)).catch(() => {}); }, []);

  async function envoyer(e) {
    e.preventDefault(); setErreur(""); setInfo(""); setBusy(true);
    try {
      if (mode === "connexion") { const r = await connecterMedecin(f.email.trim(), f.mot_de_passe); garderJetonMed(r.token); nav(p("/medecin/espace")); }
      else { await inscrireMedecin({ ...f, specialite_id: Number(f.specialite_id) }); setInfo("Demande enregistrée. La Mutuelle vérifie votre inscription à l'Ordre : vous pourrez vous connecter dès la validation de votre compte."); setMode("connexion"); }
    } catch (x) { setErreur(x.message); } finally { setBusy(false); }
  }
  return (
    <AuthShell titre={mode === "connexion" ? "Espace médecin" : "Devenir médecin partenaire"}
      lede={mode === "connexion" ? "Connectez-vous avec votre e-mail professionnel." : "Votre compte est activé après vérification de votre droit d'exercer par la Mutuelle."}
      titrePanneau="Consultez à distance, en toute sécurité" points={["Gérez vos disponibilités et vos rendez-vous", "Consultez en vidéo ou en audio", "Rédigez vos comptes rendus et ordonnances", "Messagerie sécurisée avec vos patients"]}>
      {info && <p className="info">{info}</p>}
      <form onSubmit={envoyer} className="formulaire" noValidate>
        {mode === "inscription" && (<>
          <div className="grille">
            <label className="champ"><span>Nom</span><input required value={f.nom} onChange={set("nom")} /></label>
            <label className="champ"><span>Prénoms</span><input required value={f.prenoms} onChange={set("prenoms")} /></label>
            <label className="champ"><span>Téléphone</span><input required type="tel" inputMode="tel" value={f.telephone} onChange={set("telephone")} /></label>
            <label className="champ"><span>Spécialité</span><select required value={f.specialite_id} onChange={set("specialite_id")}><option value="">—</option>{specs.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}</select></label>
            <label className="champ"><span>N° d'inscription à l'Ordre des médecins</span><input required value={f.numero_ordre} onChange={set("numero_ordre")} /></label>
          </div>
          <label className="champ"><span>Présentation (facultatif)</span><input value={f.presentation} onChange={set("presentation")} maxLength={600} placeholder="Parcours, centres d'intérêt…" /></label>
        </>)}
        <label className="champ"><span>E-mail</span><input required type="email" value={f.email} onChange={set("email")} autoComplete="username" /></label>
        <label className="champ"><span>Mot de passe</span><input required type="password" value={f.mot_de_passe} onChange={set("mot_de_passe")} autoComplete={mode === "connexion" ? "current-password" : "new-password"} />
          {mode === "inscription" && <small>8 caractères minimum, avec des lettres et des chiffres.</small>}</label>
        {mode === "inscription" && <label className="case"><input type="checkbox" checked={f.certifie_exercer} onChange={set("certifie_exercer")} /><span>Je certifie être autorisé(e) à exercer la médecine en Côte d'Ivoire et j'accepte que la Mutuelle vérifie mon inscription.</span></label>}
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        <button className="btn btn-lg bloc" disabled={busy}>{busy ? "Patientez…" : mode === "connexion" ? "Me connecter" : "Envoyer ma demande"}</button>
      </form>
      <p className="aide"><button type="button" className="lien-btn" onClick={() => { setMode(mode === "connexion" ? "inscription" : "connexion"); setErreur(""); }}>
        {mode === "connexion" ? "Je suis médecin et je veux rejoindre le réseau" : "J'ai déjà un compte"}</button></p>
    </AuthShell>
  );
}
