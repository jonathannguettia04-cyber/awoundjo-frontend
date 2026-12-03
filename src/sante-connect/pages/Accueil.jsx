import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getPharmacies, getSpecialites } from "../lib/api";
import { CONTACT, p } from "../lib/config";
import logoIcone from "../assets/logo-icone.png";
import logoComplet from "../assets/logo-complet.png";

const FAQ = [
  ["Quand ma couverture commence-t-elle ?", "Le jour où votre premier versement de 17 500 FCFA est confirmé. Vous n'avez pas à attendre le second versement pour consulter."],
  ["Combien dure l'abonnement ?", "La couverture suit l'année civile : du 1er janvier au 31 décembre 2027 pour les adhésions faites avant 2027. Ensuite, elle démarre à la confirmation du premier versement de 17 500 FCFA et se termine le 31 décembre."],
  ["Comment payer ?", "Par Mobile Money (Orange, Wave, MTN, Moov) depuis le site. Un paiement n'est confirmé que lorsque l'opérateur de paiement ou un agent de la Mutuelle l'a vérifié."],
  ["Que couvre l'abonnement ?", "Les téléconsultations avec les médecins partenaires, et 50 % de réduction sur les médicaments éligibles dans les pharmacies partenaires."],
  ["Comment suivre mon abonnement ?", "Dans votre espace adhérent, avec votre numéro d'abonné (SC-…) et votre mot de passe. Vous y voyez séparément votre situation financière et l'état de votre couverture médicale."],
];
const SPECIALITES_DEFAUT = ["Médecine générale", "Pédiatrie", "Gynécologie", "Dermatologie", "Cardiologie"];

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const long = (d) => `${d.getUTCDate() === 1 ? "1er" : d.getUTCDate()} ${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const court = (d) => `${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

// Mêmes règles que le serveur : 1er versement le 5 du mois suivant, 2e le 5 du mois d'après, couverture = année civile (1er janvier – 31 décembre, lancement 2027)
function calendrier(isoJour) {
  const [y, m, j] = isoJour.split("-").map(Number);
  const ins = new Date(Date.UTC(y, m - 1, j));
  const v1 = new Date(Date.UTC(ins.getUTCFullYear(), ins.getUTCMonth() + 1, 5));
  const v2 = new Date(Date.UTC(ins.getUTCFullYear(), ins.getUTCMonth() + 2, 5));
  const debut = ins.getUTCFullYear() < 2027 ? new Date(Date.UTC(2027, 0, 1)) : v1;
  const fin = new Date(Date.UTC(debut.getUTCFullYear(), 11, 31));
  return { ins, v1, v2, debut, fin };
}

const Icone = {
  micro: <svg viewBox="0 0 24 24"><path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" /></svg>,
  fin: <svg viewBox="0 0 24 24"><path d="M12 9c-3.3 0-6.3 1-8.4 2.6-.7.6-.7 1.6-.1 2.2l1.6 1.6c.5.5 1.3.6 1.9.2l2-1.3c.4-.3.7-.7.7-1.2v-1.2c1.4-.4 2.9-.4 4.6 0v1.2c0 .5.3.9.7 1.2l2 1.3c.6.4 1.4.3 1.9-.2l1.6-1.6c.6-.6.6-1.6-.1-2.2C18.3 10 15.3 9 12 9Z" /></svg>,
  cam: <svg viewBox="0 0 24 24"><path d="M15 8v8H5V8h10Zm2 2.5 4-2.5v8l-4-2.5v-3Z" /></svg>,
};

function Docteur() {
  return (
    <svg className="doc" viewBox="0 0 200 190" aria-hidden="true">
      <path d="M20 190c2-46 34-70 80-70s78 24 80 70Z" fill="#F2F8FD" />
      <path d="M100 122 78 190h44Z" fill="#00ADF1" opacity=".35" />
      <path d="M88 122l12 30 12-30" fill="none" stroke="#01417E" strokeWidth="5" strokeLinejoin="round" />
      <path d="M72 128c-6 18-6 34 4 44" fill="none" stroke="#1E9E6A" strokeWidth="5" strokeLinecap="round" />
      <circle cx="78" cy="174" r="7" fill="#1E9E6A" />
      <rect x="88" y="98" width="24" height="26" rx="10" fill="#8A5A3C" />
      <ellipse cx="100" cy="76" rx="30" ry="34" fill="#9A6643" />
      <path d="M70 70c2-26 18-34 32-33 18 1 28 14 28 33-8-12-18-18-30-18-12 0-22 6-30 18Z" fill="#1A1A24" />
    </svg>
  );
}
function Moi() {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true"><path d="M6 60c1-16 12-24 24-24s23 8 24 24Z" fill="#fff" opacity=".9" /><ellipse cx="30" cy="24" rx="11" ry="12" fill="#7A4E32" /><path d="M19 22c1-9 7-12 12-11 7 1 10 6 10 11-3-4-7-6-11-6s-8 2-11 6Z" fill="#1A1A24" /></svg>
  );
}
function QrDecor() {
  const cases = useMemo(() => { const a = []; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const coin = (x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5); if (coin || ((x * 7 + y * 13 + x * y) % 5 < 2)) a.push([x, y]); } return a; }, []);
  return <svg viewBox="0 0 9 9" aria-hidden="true">{cases.map(([x, y]) => <rect key={x + "-" + y} x={x} y={y} width="1" height="1" fill="#01417E" />)}</svg>;
}
function CarteDecor({ grande }) {
  return (
    <div className={"mini-carte" + (grande ? " grande" : "")} aria-hidden="true">
      <header><img src={logoIcone} alt="" /><span>Awoundjô Santé Connect</span></header>
      <div className="ligne">
        <div><small>Carte numérique · exemple</small><b>SC-2027-••••••</b></div>
        <div className="qr"><QrDecor /></div>
      </div>
      <div className="ligne"><div><small>Valable jusqu'au 31 déc.</small></div><span className="actif">ACTIF</span></div>
    </div>
  );
}

function Scene() {
  const [t, setT] = useState(252);
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  const mm = String(Math.floor(t / 60)).padStart(2, "0"), ss = String(t % 60).padStart(2, "0");
  return (
    <div className="scene" aria-hidden="true"><div className="scene-in">
      <div className="hexline hex" /><div className="hexbig hex" />
      <div className="phone"><div className="screen">
        <div className="call">
          <div className="live"><i />{mm}:{ss}</div>
          <div className="moi-cam"><Moi /></div>
          <Docteur />
          <div className="ctrl"><span>{Icone.micro}</span><span>{Icone.cam}</span><span className="fin">{Icone.fin}</span></div>
        </div>
        <div className="chat">
          <div className="bulle-chat dr">Bonjour, je vous écoute. Depuis quand avez-vous de la fièvre ?</div>
          <div className="bulle-chat pt">Depuis hier soir, docteur.</div>
          <div className="bulle-chat rx">Ordonnance envoyée dans votre espace</div>
        </div>
      </div></div>
      <div className="puce p1"><i>✓</i>Sans vous déplacer</div>
      <div className="puce p2"><i>%</i>−50 % médicaments éligibles</div>
      <CarteDecor />
    </div></div>
  );
}

function Simulateur() {
  const auj = new Date().toISOString().slice(0, 10);
  const [jour, setJour] = useState(auj);
  const [cle, setCle] = useState(0);
  const c = useMemo(() => calendrier(jour || auj), [jour, auj]);
  useEffect(() => { setCle((x) => x + 1); }, [jour]);
  const mois = Array.from({ length: 12 - c.debut.getUTCMonth() }, (_, i) => new Date(Date.UTC(c.debut.getUTCFullYear(), c.debut.getUTCMonth() + i, 1)));
  return (
    <div className="wrap simu">
      <div>
        <h2>Voyez votre année de couverture, date par date</h2>
        <p className="lede" style={{ color: "var(--gris)" }}>Trois paiements pour 50 000 FCFA. Choisissez votre jour d'inscription : le calendrier se calcule tout seul.</p>
        <div className="simu-ctrl">
          <label htmlFor="sc-date">Je m'inscris le</label>
          <input id="sc-date" type="date" value={jour} min={auj} onChange={(e) => setJour(e.target.value || auj)} />
          <small>Estimation. Les dates réelles figurent dans votre espace après l'inscription. La couverture démarre quand le premier versement est <b>confirmé</b>.</small>
        </div>
      </div>
      <div className="cal">
        <ol className="cal-pas" aria-label="Calendrier des trois paiements">
          <li><span className="marque hex">1</span><div><strong>Frais d'adhésion</strong><em>Le {long(c.ins)}, à l'inscription</em></div><span className="mt">15 000<small> F</small></span></li>
          <li className="cle"><span className="marque hex">2</span><div><strong>Premier versement</strong><em>Avant le {long(c.v1)} · confirmation requise</em></div><span className="mt">17 500<small> F</small></span></li>
          <li><span className="marque hex">3</span><div><strong>Second versement</strong><em>Avant le {long(c.v2)} · solde de l'abonnement</em></div><span className="mt">17 500<small> F</small></span></li>
        </ol>
        <div className="couv">
          <div className="couv-titre"><span>Couverture médicale</span><b>du {long(c.debut)} au {long(c.fin)}</b></div>
          <div className="mois on" key={cle} aria-hidden="true">{mois.map((_, i) => <i key={i} style={{ "--i": i }} />)}</div>
          <div className="mois-lgd" aria-hidden="true"><span>{court(mois[0])}</span><span>{mois.length} mois</span><span>{court(mois[mois.length - 1])}</span></div>
          <p className="couv-note">Le second versement solde l'abonnement. Il ne crée pas de nouvelle période de couverture.</p>
        </div>
      </div>
    </div>
  );
}

function Services() {
  const [tab, setTab] = useState("tele");
  const onglets = [["tele", "Téléconsultation"], ["pharma", "Pharmacies et ordonnance"], ["carte", "Carte numérique"]];
  return (
    <div className="wrap">
      <h2>Tout se passe depuis votre téléphone</h2>
      <div className="onglets-svc" role="tablist" aria-label="Services">
        {onglets.map(([id, lb]) => (<button key={id} role="tab" id={`t-${id}`} aria-selected={tab === id} aria-controls={`p-${id}`} onClick={() => setTab(id)}>{lb}</button>))}
      </div>
      {tab === "tele" && (
        <div className="svc" role="tabpanel" id="p-tele" aria-labelledby="t-tele">
          <div>
            <h3>Un médecin partenaire, en vidéo ou en audio</h3>
            <ul>
              <li>Choisissez la spécialité, le médecin et un créneau libre dans les 14 prochains jours.</li>
              <li>Décrivez vos symptômes et joignez vos documents médicaux.</li>
              <li>Échangez par messagerie sécurisée et retrouvez le compte rendu dans votre espace.</li>
            </ul>
            <p className="tarifs-tele"><b>Médecine générale : 5 000 F</b> au lieu de 10 000 F<br /><b>Spécialiste : 7 500 F</b> au lieu de 15 000 F<br /><small>Tarif abonné, soit 50 % de réduction.</small></p>
          </div>
          <div className="mock" aria-hidden="true">
            <div className="rdv"><span><b>Médecine générale</b><br />Créneau libre</span><span className="tag">Disponible</span></div>
            <div className="creneaux"><span>09:00</span><span className="sel">09:30</span><span>10:00</span><span>10:30</span><span>11:00</span></div>
            <div className="rdv"><span><b>Votre demande</b><br />Fièvre depuis hier soir</span><span className="tag att">En attente du médecin</span></div>
          </div>
        </div>
      )}
      {tab === "pharma" && (
        <div className="svc" role="tabpanel" id="p-pharma" aria-labelledby="t-pharma">
          <div>
            <h3>Votre ordonnance, puis 50 % de réduction</h3>
            <ul>
              <li>Le médecin vous envoie une ordonnance électronique quand elle est médicalement indiquée.</li>
              <li>Vous choisissez une pharmacie partenaire proche de chez vous.</li>
              <li>La réduction de 50 % s'applique aux médicaments éligibles, selon les conventions avec les pharmacies.</li>
            </ul>
          </div>
          <div className="mock" aria-hidden="true">
            <div className="calc">
              <div><span>Médicaments éligibles</span><span>10 000 F</span></div>
              <div className="red"><span>Réduction Awoundjô (50 %)</span><span>− 5 000 F</span></div>
              <div className="tot"><span>À payer</span><span>5 000 F</span></div>
            </div>
            <div className="ex">Exemple de calcul</div>
          </div>
        </div>
      )}
      {tab === "carte" && (
        <div className="svc" role="tabpanel" id="p-carte" aria-labelledby="t-carte">
          <div>
            <h3>Votre carte d'adhérent toujours sur vous</h3>
            <ul>
              <li>Photo, numéro d'adhérent, dates de couverture et statut ACTIF ou EXPIRÉ.</li>
              <li>Un QR code permet à la pharmacie de vérifier vos droits, sans voir d'information médicale.</li>
              <li>Téléchargeable en image depuis votre espace.</li>
            </ul>
          </div>
          <div className="mock" aria-hidden="true"><CarteDecor grande /></div>
        </div>
      )}
    </div>
  );
}

export default function Accueil() {
  const [pharmacies, setPharmacies] = useState([]);
  const [specs, setSpecs] = useState(SPECIALITES_DEFAUT);
  const [flottant, setFlottant] = useState(false);
  const heroRef = useRef(null);
  useEffect(() => { getPharmacies().then(setPharmacies); getSpecialites().then((r) => r.specialites?.length && setSpecs(r.specialites.map((s) => s.nom))).catch(() => {}); }, []);
  useEffect(() => {
    if (!heroRef.current || !("IntersectionObserver" in window)) return;
    const o = new IntersectionObserver(([e]) => setFlottant(!e.isIntersecting), { threshold: 0 });
    o.observe(heroRef.current); return () => o.disconnect();
  }, []);

  return (
    <>
      <section className="h-hero" ref={heroRef}>
        <div className="hexmotif hexmotif-layer" aria-hidden="true" />
        <div className="wrap h-hero-in">
          <div>
            <h1>Un médecin à portée de téléphone. Vos médicaments à moitié prix.</h1>
            <p className="lede">Avec Awoundjô Santé Connect, la Mutuelle Santé Awoundjô vous offre la téléconsultation et <b>50 % de réduction</b> sur les médicaments éligibles en pharmacie partenaire, pour <b>50 000 FCFA par an</b>.</p>
            <div className="cta-row">
              <Link to={p("/adherer")} className="btn btn-blanc btn-lg">ADHÉRER MAINTENANT</Link>
              <a href="#calendrier" className="lien">Voir mon calendrier de paiement</a>
            </div>
            <ul className="h-points">
              <li><b>1er janv. – 31 déc.</b>couverture de l'année 2027</li>
              <li><b>3 paiements</b>15 000 + 17 500 + 17 500 F</li>
              <li><b>−50 %</b>sur les médicaments éligibles</li>
            </ul>
          </div>
          <Scene />
        </div>
      </section>

      <section className="sec" id="calendrier"><Simulateur /></section>

      <section className="sec alt" id="avantages"><Services /></section>

      <section className="sec" id="specialites">
        <div className="wrap">
          <h2>Les spécialités à consulter</h2>
          <p className="lede" style={{ color: "var(--gris)" }}>De nouvelles spécialités peuvent être ajoutées au fil des partenariats.</p>
          <div className="chips">{specs.map((s) => <span key={s}>{s}</span>)}</div>
        </div>
      </section>

      <section className="sec alt" id="reseau">
        <div className="wrap reseau">
          <article>
            <h2>Médecins partenaires</h2>
            <p>Vous êtes médecin ? Demandez un accès. La Mutuelle vérifie votre inscription à l'Ordre et votre droit d'exercer avant d'ouvrir votre compte.</p>
            <Link to={p("/medecin")} className="btn">Rejoindre le réseau</Link>
          </article>
          <article>
            <h2>Pharmacies partenaires</h2>
            {pharmacies.length > 0 ? (
              <ul className="liste">{pharmacies.map((ph) => <li key={ph.id || ph.name}><b>{ph.name}</b>{ph.city ? <span> — {ph.city}</span> : null}</li>)}</ul>
            ) : (
              <p>La liste des pharmacies partenaires est communiquée à l'adhésion et dans votre espace abonné.</p>
            )}
          </article>
        </div>
      </section>

      <section className="sec" id="conditions">
        <div className="wrap">
          <h2>Conditions d'adhésion</h2>
          <ul className="regles">
            <li>Abonnement individuel de 50 000 FCFA, valable du 1er janvier au 31 décembre.</li>
            <li>Paiement en trois étapes : 15 000 FCFA (adhésion), puis deux versements de 17 500 FCFA.</li>
            <li>La couverture démarre à la confirmation du premier versement de 17 500 FCFA.</li>
            <li>Une photo d'identité ou de profil et une personne à contacter en cas d'urgence sont demandées à l'inscription.</li>
            <li>Vos données personnelles sont traitées avec votre consentement, pour la gestion de votre abonnement. Vos données médicales ne servent jamais à de la publicité.</li>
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
          <div><h2>Déjà abonné ?</h2><p>Retrouvez votre carte, vos paiements et vos consultations dans votre espace.</p><Link to={p("/espace")} className="btn btn-clair">Accéder à mon espace</Link></div>
        </div>
      </section>

      <section className="bandeau">
        <div className="hexmotif hexmotif-layer" style={{ position: "absolute", inset: 0 }} aria-hidden="true" />
        <div className="wrap bandeau-in">
          <div>
            <h2>Prêt à adhérer ?</h2>
            <p>L'inscription prend quelques minutes. Vous réglez d'abord 15 000 FCFA de frais d'adhésion, puis votre couverture démarre au premier versement de 17 500 FCFA.</p>
            <Link to={p("/adherer")} className="btn btn-blanc btn-lg">ADHÉRER MAINTENANT</Link>
          </div>
          <div className="logo-badge"><img src={logoComplet} alt="Mutuelle Santé Awoundjô" /></div>
        </div>
      </section>

      <div className={"cta-flottant" + (flottant ? " vu" : "")} aria-hidden={!flottant}>
        <span>Santé Connect<b>50 000 F / an</b></span>
        <Link to={p("/adherer")} className="btn btn-blanc btn-sm" tabIndex={flottant ? 0 : -1}>Adhérer</Link>
      </div>
    </>
  );
}
