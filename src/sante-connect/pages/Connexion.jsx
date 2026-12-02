import { p } from "../lib/config";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "./AuthShell.jsx";
import { seConnecter, creerMdp, garderJeton } from "../lib/api";

export default function Connexion() {
  const nav = useNavigate();
  const [mode, setMode] = useState("connexion");
  const [f, setF] = useState({ identifiant: "", mot_de_passe: "", numero: "", telephone: "", date_naissance: "" });
  const [erreur, setErreur] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function envoyer(e) {
    e.preventDefault(); setErreur(""); setBusy(true);
    try {
      const r = mode === "connexion"
        ? await seConnecter(f.identifiant.trim(), f.mot_de_passe)
        : await creerMdp({ numero: f.numero.trim(), telephone: f.telephone.trim(), date_naissance: f.date_naissance, mot_de_passe: f.mot_de_passe });
      garderJeton(r.token); nav(p("/espace"));
    } catch (x) { setErreur(x.message); } finally { setBusy(false); }
  }

  return (
    <AuthShell titre={mode === "connexion" ? "Mon espace adhérent" : "Créer mon mot de passe"}
      lede={mode === "connexion" ? "Connectez-vous avec votre numéro d'abonné (ou votre téléphone) et votre mot de passe." : "Pour un compte créé avant l'ouverture des espaces personnels. Confirmez votre identité, puis choisissez un mot de passe."}
      titrePanneau="Votre santé, simplement" points={["Votre carte numérique avec QR code", "Vos paiements, reçus et échéances", "Vos téléconsultations et ordonnances", "Une assistance si vous avez un souci"]}>
      <form onSubmit={envoyer} className="formulaire" noValidate>
        {mode === "connexion" ? (
          <label className="champ"><span>Numéro d'abonné ou téléphone</span><input required value={f.identifiant} onChange={set("identifiant")} placeholder="SC-2027-000001" autoComplete="username" /></label>
        ) : (
          <div className="grille">
            <label className="champ"><span>Numéro d'abonné</span><input required value={f.numero} onChange={set("numero")} placeholder="SC-2027-000001" /></label>
            <label className="champ"><span>Téléphone</span><input required type="tel" inputMode="tel" value={f.telephone} onChange={set("telephone")} /></label>
            <label className="champ"><span>Date de naissance</span><input required type="date" value={f.date_naissance} onChange={set("date_naissance")} /></label>
          </div>
        )}
        <label className="champ"><span>{mode === "connexion" ? "Mot de passe" : "Nouveau mot de passe"}</span>
          <input required type="password" value={f.mot_de_passe} onChange={set("mot_de_passe")} autoComplete={mode === "connexion" ? "current-password" : "new-password"} />
          {mode !== "connexion" && <small>8 caractères minimum, avec des lettres et des chiffres.</small>}
        </label>
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        <button className="btn btn-lg bloc" disabled={busy}>{busy ? "Patientez…" : mode === "connexion" ? "Me connecter" : "Créer et entrer"}</button>
      </form>
      <p className="aide">
        {mode === "connexion"
          ? <><button type="button" className="lien-btn" onClick={() => { setMode("creer"); setErreur(""); }}>Je n'ai pas encore de mot de passe</button> · <Link to={p("/adherer")}>Adhérer</Link></>
          : <button type="button" className="lien-btn" onClick={() => { setMode("connexion"); setErreur(""); }}>Retour à la connexion</button>}
      </p>
    </AuthShell>
  );
}
