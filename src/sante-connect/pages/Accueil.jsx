import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getPharmacies } from "../lib/api";
import { CONTACT, p } from "../lib/config";

const ETAPES = [
  { montant: "6 000", titre: "Frais d'adhésion", quand: "À l'inscription", note: "Votre compte est enregistré. La couverture n'est pas encore active." },
  { montant: "17 500", titre: "Premier versement", quand: "Le 5 du mois suivant", note: "Dès sa confirmation, votre couverture démarre pour 12 mois.", cle: true },
  { montant: "17 500", titre: "Second versement", quand: "Le mois suivant", note: "Il solde votre abonnement. Aucune nouvelle période de couverture." },
];

const FAQ = [
  ["Quand ma couverture commence-t-elle ?", "Le jour où votre premier versement de 17 500 FCFA est confirmé. Vous n'avez pas à attendre le second versement pour consulter."],
  ["Combien dure l'abonnement ?", "12 mois à partir de la confirmation du premier versement de 17 500 FCFA. La date de fin est calculée automatiquement."],
  ["Comment payer ?", "Par Mobile Money (Orange, Wave, MTN, Moov) depuis le site. Un paiement n'est confirmé que lorsque l'opérateur de paiement ou un agent de la Mutuelle l'a vérifié."],
  ["Que couvre l'abonnement ?", "Les téléconsultations avec les médecins partenaires, et 50 % de réduction sur les médicaments éligibles dans les pharmacies partenaires."],
  ["Comment suivre mon abonnement ?", "Avec votre numéro d'abonné (SC-…) et votre téléphone, sur la page « Suivre mon abonnement ». Vous y voyez séparément votre situation financière et l'état de votre couverture médicale."],
];

function Frise() {
  return (
    <ol className="frise" aria-label="Calendrier des trois paiements">
      {ETAPES.map((e, i) => (
        <li key={i} className={e.cle ? "etape cle" : "etape"}>
          {e.cle && <span className="demarre">La couverture démarre ici</span>}
          <span className="montant">{e.montant}<small> F</small></span>
          <strong>{e.titre}</strong>
          <em>{e.quand}</em>
          <p>{e.note}</p>
        </li>
      ))}
    </ol>
  );
}

export default function Accueil() {
  const [pharmacies, setPharmacies] = useState([]);
  useEffect(() => { getPharmacies().then(setPharmacies); }, []);

  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <div className="hero-txt">
            <h1>Consultez un médecin à distance. Vos médicaments à moitié prix.</h1>
            <p className="lede">Awoundjô Santé Connect, c'est un abonnement annuel de <b>41 000 FCFA</b> pour la téléconsultation et 50 % de réduction sur les médicaments éligibles dans les pharmacies partenaires.</p>
            <div className="cta-row">
              <Link to={p("/adherer")} className="btn btn-lg">ADHÉRER MAINTENANT</Link>
              <a href="#paiement" className="lien">Voir les modalités de paiement</a>
            </div>
          </div>
          <div className="hero-card" id="paiement">
            <h2>Votre année de couverture</h2>
            <Frise />
            <p className="total">Total : 41 000 FCFA pour 12 mois</p>
          </div>
        </div>
      </section>

      <section className="sec" id="avantages">
        <div className="wrap">
          <h2>Ce que vous obtenez</h2>
          <div className="trio">
            <article><h3>Téléconsultation</h3><p>Consultez un médecin partenaire depuis votre téléphone, sans vous déplacer. L'ordonnance vous est transmise dans votre espace.</p></article>
            <article><h3>Orientation vers les pharmacies</h3><p>Trouvez une pharmacie partenaire près de chez vous pour retirer vos médicaments.</p></article>
            <article><h3>50 % sur les médicaments éligibles</h3><p>La réduction s'applique aux médicaments éligibles achetés dans le réseau de pharmacies partenaires.</p></article>
          </div>
        </div>
      </section>

      <section className="sec alt" id="reseau">
        <div className="wrap duo">
          <div>
            <h2>Médecins partenaires</h2>
            <p>Les médecins qui consultent sur la plateforme demandent un accès. La Mutuelle valide chaque demande selon la spécialité et les informations fournies avant d'ouvrir le compte.</p>
          </div>
          <div>
            <h2>Pharmacies partenaires</h2>
            {pharmacies.length > 0 ? (
              <ul className="liste">{pharmacies.map((p) => <li key={p.id || p.name}><b>{p.name}</b>{p.city ? <span> — {p.city}</span> : null}</li>)}</ul>
            ) : (
              <p>La liste des pharmacies partenaires est communiquée à l'adhésion et dans votre espace abonné.</p>
            )}
          </div>
        </div>
      </section>

      <section className="sec" id="conditions">
        <div className="wrap">
          <h2>Conditions d'adhésion</h2>
          <ul className="regles">
            <li>Abonnement individuel de 41 000 FCFA, valable 12 mois.</li>
            <li>Paiement en trois étapes : 6 000 FCFA (adhésion), puis deux versements de 17 500 FCFA.</li>
            <li>La couverture démarre à la confirmation du premier versement de 17 500 FCFA.</li>
            <li>Une pièce d'identité ou une photo de profil, ainsi qu'une personne à contacter en cas d'urgence, sont demandées à l'inscription.</li>
            <li>Vos données personnelles sont traitées avec votre consentement, pour la gestion de votre abonnement.</li>
          </ul>
        </div>
      </section>

      <section className="sec alt" id="faq">
        <div className="wrap faq">
          <h2>Questions fréquentes</h2>
          {FAQ.map(([q, r]) => (<details key={q}><summary>{q}</summary><p>{r}</p></details>))}
        </div>
      </section>

      <section className="sec" id="contact">
        <div className="wrap duo">
          <div>
            <h2>Contacter la Mutuelle</h2>
            <ul className="liste">
              {CONTACT.phone && <li>Téléphone : <a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a></li>}
              {CONTACT.whatsapp && <li>WhatsApp : <a href={`https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`}>{CONTACT.whatsapp}</a></li>}
              {CONTACT.email && <li>E-mail : <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>}
              {CONTACT.adresse && <li>{CONTACT.adresse}</li>}
              {!CONTACT.phone && !CONTACT.whatsapp && !CONTACT.email && !CONTACT.adresse && <li>Les coordonnées de la Mutuelle seront affichées ici.</li>}
            </ul>
          </div>
          <div className="final">
            <h2>Prêt à adhérer ?</h2>
            <p>L'inscription prend quelques minutes. Vous payez d'abord 6 000 FCFA de frais d'adhésion.</p>
            <Link to={p("/adherer")} className="btn btn-lg">ADHÉRER MAINTENANT</Link>
          </div>
        </div>
      </section>
    </>
  );
}
