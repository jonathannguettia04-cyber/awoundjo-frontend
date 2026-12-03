import { useState } from "react";
import { Link } from "react-router-dom";
import { inscrire, payer, memoriser, garderJeton } from "../lib/api";
import { fcfa, jour, p } from "../lib/config";

const METHODES = [["orange", "Orange Money"], ["wave", "Wave"], ["mtn", "MTN MoMo"], ["moov", "Moov Money"]];
const VIDE = {
  nom: "", prenoms: "", date_naissance: "", sexe: "", telephone: "", email: "", ville: "", commune: "", quartier: "",
  urgence_nom: "", urgence_telephone: "", urgence_lien: "", mot_de_passe: "", accepte_conditions: false, consentement_donnees: false,
};

// Réduit la photo (≈ 320 px, JPEG) pour rester sous la limite d'envoi
function reduirePhoto(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\//.test(file.type)) return reject(new Error("Choisissez une image."));
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 320, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => reject(new Error("Image illisible."));
    img.src = url;
  });
}

function Champ({ label, children, aide }) {
  return (<label className="champ"><span>{label}</span>{children}{aide && <small>{aide}</small>}</label>);
}

export default function Adherer() {
  const [f, setF] = useState(VIDE);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [erreur, setErreur] = useState("");
  const [ok, setOk] = useState(null);
  const [methode, setMethode] = useState("orange");

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function choisirPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try { setPhoto(await reduirePhoto(file)); setErreur(""); } catch (x) { setErreur(x.message); }
  }

  async function envoyer(e) {
    e.preventDefault(); setErreur(""); setBusy(true);
    try {
      const r = await inscrire({ ...f, photo, accepte_conditions: f.accepte_conditions, consentement_donnees: f.consentement_donnees });
      memoriser(r.numero, f.telephone); if (r.token) garderJeton(r.token);
      setOk(r); window.scrollTo(0, 0);
    } catch (x) { setErreur(x.message); } finally { setBusy(false); }
  }

  async function payerAdhesion() {
    setErreur(""); setBusy(true);
    try {
      const r = await payer({ numero: ok.numero, telephone: f.telephone, methode });
      window.location.href = r.redirect_url;
    } catch (x) { setErreur(x.message); setBusy(false); }
  }

  if (ok) {
    return (
      <section className="sec"><div className="wrap etroit">
        <div className="succes">
          <p className="badge-ok">Préinscription enregistrée</p>
          <h1>Bienvenue, {ok.prenoms}</h1>
          <p>Votre numéro d'abonné : <b className="num">{ok.numero}</b>. Notez-le : il vous sert, avec votre téléphone, à suivre votre abonnement.</p>
          <ol className="prochaines">
            <li><b>Maintenant :</b> payez les frais d'adhésion de {fcfa(ok.prochain_paiement.montant)}.</li>
            <li><b>Avant le {jour(ok.echeances.versement_1)} :</b> 1er versement de 17 500 FCFA. Sa confirmation active votre couverture, valable jusqu'au 31 décembre.</li>
            <li><b>Avant le {jour(ok.echeances.versement_2)} :</b> 2e versement de 17 500 FCFA, qui solde l'abonnement.</li>
          </ol>
          <div className="champ"><span>Payer avec</span>
            <div className="choix">{METHODES.map(([id, lb]) => (
              <button key={id} type="button" aria-pressed={methode === id} onClick={() => setMethode(id)}>{lb}</button>))}</div>
          </div>
          {erreur && <p className="erreur" role="alert">{erreur}</p>}
          <button className="btn btn-lg bloc" onClick={payerAdhesion} disabled={busy}>{busy ? "Redirection…" : `Payer ${fcfa(ok.prochain_paiement.montant)}`}</button>
          <p className="aide"><Link to={p("/espace")}>Je paierai plus tard : aller dans mon espace</Link></p>
        </div>
      </div></section>
    );
  }

  return (
    <section className="sec"><div className="wrap etroit">
      <h1>Adhérer à Awoundjô Santé Connect</h1>
      <p className="lede">Abonnement annuel de 50 000 FCFA. Vous réglez d'abord 15 000 FCFA de frais d'adhésion.</p>
      <form onSubmit={envoyer} className="formulaire" noValidate>
        <fieldset><legend>Vous</legend>
          <div className="grille">
            <Champ label="Nom"><input required value={f.nom} onChange={set("nom")} autoComplete="family-name" /></Champ>
            <Champ label="Prénoms"><input required value={f.prenoms} onChange={set("prenoms")} autoComplete="given-name" /></Champ>
            <Champ label="Date de naissance"><input required type="date" value={f.date_naissance} onChange={set("date_naissance")} max={new Date().toISOString().slice(0, 10)} autoComplete="bday" /></Champ>
            <Champ label="Sexe (facultatif)">
              <select value={f.sexe} onChange={set("sexe")}><option value="">—</option><option value="F">Femme</option><option value="M">Homme</option></select>
            </Champ>
            <Champ label="Téléphone" aide="10 chiffres, par exemple 0707070707"><input required type="tel" inputMode="tel" value={f.telephone} onChange={set("telephone")} autoComplete="tel" /></Champ>
            <Champ label="Adresse e-mail (facultatif)"><input type="email" value={f.email} onChange={set("email")} autoComplete="email" /></Champ>
          </div>
        </fieldset>

        <fieldset><legend>Où vous habitez</legend>
          <div className="grille">
            <Champ label="Ville"><input required value={f.ville} onChange={set("ville")} /></Champ>
            <Champ label="Commune"><input value={f.commune} onChange={set("commune")} /></Champ>
            <Champ label="Quartier"><input value={f.quartier} onChange={set("quartier")} /></Champ>
          </div>
        </fieldset>

        <fieldset><legend>Photo</legend>
          <div className="photo">
            {photo ? <img src={photo} alt="Aperçu de votre photo" width="88" height="88" /> : <div className="photo-vide" aria-hidden="true" />}
            <Champ label="Photo d'identité ou de profil (facultatif)"><input type="file" accept="image/*" onChange={choisirPhoto} /></Champ>
          </div>
        </fieldset>

        <fieldset><legend>Personne à contacter en cas d'urgence</legend>
          <div className="grille">
            <Champ label="Nom et prénoms"><input required value={f.urgence_nom} onChange={set("urgence_nom")} /></Champ>
            <Champ label="Téléphone"><input required type="tel" inputMode="tel" value={f.urgence_telephone} onChange={set("urgence_telephone")} /></Champ>
            <Champ label="Lien avec vous (facultatif)"><input value={f.urgence_lien} onChange={set("urgence_lien")} placeholder="Conjoint, parent, ami…" /></Champ>
          </div>
        </fieldset>

        <fieldset><legend>Votre compte</legend>
          <Champ label="Choisissez un mot de passe" aide="8 caractères minimum, avec des lettres et des chiffres. Il vous servira à entrer dans votre espace."><input required type="password" value={f.mot_de_passe} onChange={set("mot_de_passe")} autoComplete="new-password" minLength={8} /></Champ>
        </fieldset>

        <label className="case"><input type="checkbox" checked={f.accepte_conditions} onChange={set("accepte_conditions")} />
          <span>J'ai lu et j'accepte les conditions d'adhésion : 50 000 FCFA pour la couverture du 1er janvier au 31 décembre, payés en trois étapes (15 000 + 17 500 + 17 500 FCFA).</span></label>
        <label className="case"><input type="checkbox" checked={f.consentement_donnees} onChange={set("consentement_donnees")} />
          <span>Je consens au traitement de mes données personnelles pour la gestion de mon abonnement et de mes prestations.</span></label>

        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        <button className="btn btn-lg bloc" disabled={busy}>{busy ? "Envoi…" : "Valider ma préinscription"}</button>
      </form>
    </div></section>
  );
}
