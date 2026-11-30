import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getStatut, payer, memoriser, recuperer } from "../lib/api";
import { fcfa, jour } from "../lib/config";

const METHODES = [["orange", "Orange Money"], ["wave", "Wave"], ["mtn", "MTN MoMo"], ["moov", "Moov Money"]];
const TYPES = { ADHESION: "Frais d'adhésion", VERSEMENT_1: "Premier versement", VERSEMENT_2: "Second versement" };
const STATUT_P = { CONFIRME: "Confirmé", EN_ATTENTE: "En attente", ECHOUE: "Échoué", ANNULE: "Annulé" };

export default function Suivi() {
  const [params] = useSearchParams();
  const memo = recuperer();
  const [numero, setNumero] = useState(params.get("numero") || memo?.numero || "");
  const [tel, setTel] = useState(memo?.telephone || "");
  const [data, setData] = useState(null);
  const [erreur, setErreur] = useState("");
  const [busy, setBusy] = useState(false);
  const [methode, setMethode] = useState("orange");
  const retour = params.get("paiement");

  async function chercher(e) {
    e?.preventDefault(); setErreur(""); setBusy(true);
    try { const d = await getStatut(numero.trim(), tel.trim()); setData(d); memoriser(numero.trim(), tel.trim()); }
    catch (x) { setErreur(x.message); setData(null); } finally { setBusy(false); }
  }
  useEffect(() => { if (numero && tel) chercher(); /* eslint-disable-next-line */ }, []);

  async function payerEtape(id) {
    setErreur(""); setBusy(true);
    try { const r = await payer({ numero: numero.trim(), telephone: tel.trim(), paiement_id: id, methode }); window.location.href = r.redirect_url; }
    catch (x) { setErreur(x.message); setBusy(false); }
  }

  const actif = data?.statut_medical === "ACTIF";

  return (
    <section className="sec"><div className="wrap etroit">
      <h1>Suivre mon abonnement</h1>
      {retour === "ok" && <p className="info">Merci. Votre paiement est en cours de vérification : la situation ci-dessous se met à jour dès sa confirmation.</p>}
      {retour === "echec" && <p className="erreur">Le paiement n'a pas abouti. Vous pouvez réessayer ci-dessous.</p>}

      <form onSubmit={chercher} className="formulaire recherche">
        <label className="champ"><span>Numéro d'abonné</span><input value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="SC-2027-000001" required /></label>
        <label className="champ"><span>Téléphone</span><input type="tel" inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} required /></label>
        <button className="btn" disabled={busy}>{busy ? "Recherche…" : "Afficher"}</button>
      </form>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}

      {data && (
        <div className="fiche">
          <h2>{data.prenoms} {data.nom} <small>{data.numero}</small></h2>
          <div className="duo-statut">
            <div className="statut fin"><span>Situation financière</span><b>{data.libelle_financier}</b><em>Payé {fcfa(data.total_confirme)} sur {fcfa(data.prix_total)} · reste {fcfa(data.reste)}</em></div>
            <div className={`statut med ${actif ? "on" : ""}`}><span>Couverture médicale</span><b>{data.libelle_medical}</b>
              <em>{data.date_debut ? `Du ${jour(data.date_debut)} au ${jour(data.date_fin)}` : "Démarre à la confirmation du premier versement de 17 500 FCFA"}</em></div>
          </div>

          <h3>Vos paiements</h3>
          <ul className="paiements">
            {data.paiements.map((p) => (
              <li key={p.id}>
                <div><b>{TYPES[p.type]}</b> — {fcfa(p.montant)}<small>Avant le {jour(p.echeance)}</small></div>
                {p.statut === "CONFIRME"
                  ? <span className="pastille ok">{STATUT_P[p.statut]} le {jour(p.confirme_le)}</span>
                  : <button className="btn btn-sm" disabled={busy} onClick={() => payerEtape(p.id)}>Payer</button>}
              </li>
            ))}
          </ul>
          {data.paiements.some((p) => p.statut !== "CONFIRME") && (
            <div className="champ"><span>Payer avec</span>
              <div className="choix">{METHODES.map(([id, lb]) => (<button key={id} type="button" aria-pressed={methode === id} onClick={() => setMethode(id)}>{lb}</button>))}</div>
            </div>
          )}
        </div>
      )}
    </div></section>
  );
}
