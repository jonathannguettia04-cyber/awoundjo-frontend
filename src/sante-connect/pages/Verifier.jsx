import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { verifierCarte } from "../lib/api";
import { jour } from "../lib/config";

// Page publique ouverte en scannant le QR d'une carte : réponse minimale, aucune donnée médicale ni financière.
export default function Verifier() {
  const { token } = useParams();
  const [d, setD] = useState(null); const [erreur, setErreur] = useState("");
  useEffect(() => { verifierCarte(token).then(setD).catch((e) => setErreur(e.message)); }, [token]);

  return (
    <section className="sec"><div className="wrap etroit">
      <h1>Vérification de carte</h1>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      {!d && !erreur && <p>Vérification en cours…</p>}
      {d && (
        <div className={`verdict ${d.valide ? "ok" : "ko"}`} role="status">
          <div className="verdict-etat">{d.valide ? "Couverture ACTIVE" : d.statut === "EXPIRE" ? "Couverture EXPIRÉE" : "Couverture NON ACTIVÉE"}</div>
          <div className="verdict-id">
            {d.photo ? <img src={d.photo} alt="Photo de l'adhérent" width="96" height="96" /> : <div className="photo-vide" aria-hidden="true" />}
            <div><b>{d.prenoms} {d.nom}</b><br /><span className="num">{d.numero}</span>{d.date_fin && <><br /><small>Valable jusqu'au {jour(d.date_fin)}</small></>}</div>
          </div>
          <p className="verdict-note">Comparez la photo avec la personne présente. Cette page ne contient aucune information médicale.</p>
        </div>
      )}
    </div></section>
  );
}
