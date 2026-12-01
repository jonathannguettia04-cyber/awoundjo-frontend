import { API } from "./config";

async function req(path, options) {
  let r;
  try { r = await fetch(`${API}/api/sante-connect${path}`, { headers: { "Content-Type": "application/json" }, ...options }); }
  catch { throw new Error("Connexion impossible. Vérifiez votre réseau et réessayez."); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.success === false) throw new Error(d.error || d.message || "Une erreur est survenue.");
  return d.data;
}
export const getTarifs = () => req("/tarifs");
export const inscrire = (body) => req("/inscription", { method: "POST", body: JSON.stringify(body) });
export const getStatut = (numero, telephone) =>
  req(`/statut?numero=${encodeURIComponent(numero)}&telephone=${encodeURIComponent(telephone)}`);
export const payer = (body) => req("/paiements/payer", { method: "POST", body: JSON.stringify(body) });

// Pharmacies partenaires : liste publique du réseau existant (échec silencieux)
export async function getPharmacies() {
  try {
    const r = await fetch(`${API}/api/healthcare/providers`);
    const d = await r.json();
    const list = d?.data?.providers || d?.providers || d?.data || [];
    return (Array.isArray(list) ? list : []).filter((p) => p.type === "pharmacy").slice(0, 12);
  } catch { return []; }
}

export function memoriser(numero, telephone) { try { localStorage.setItem("sc_abonne", JSON.stringify({ numero, telephone })); } catch {} }
export function recuperer() { try { return JSON.parse(localStorage.getItem("sc_abonne") || "null"); } catch { return null; } }

// ── Compte abonné (jeton en sessionStorage : disparaît à la fermeture de l'onglet) ──
const CLE = "sc_token";
export const jeton = () => { try { return sessionStorage.getItem(CLE) || ""; } catch { return ""; } };
export const garderJeton = (t) => { try { sessionStorage.setItem(CLE, t); } catch {} };
export const deconnecter = () => { try { sessionStorage.removeItem(CLE); } catch {} };

async function reqAuth(path, options = {}) {
  let r;
  try { r = await fetch(`${API}/api/sante-connect${path}`, { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${jeton()}` } }); }
  catch { throw new Error("Connexion impossible. Vérifiez votre réseau et réessayez."); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { deconnecter(); const e = new Error(d.error || "Session expirée."); e.expire = true; throw e; }
  if (!r.ok || d.success === false) throw new Error(d.error || d.message || "Une erreur est survenue.");
  return d.data;
}
export const seConnecter = (identifiant, mot_de_passe) => req("/auth/connexion", { method: "POST", body: JSON.stringify({ identifiant, mot_de_passe }) });
export const creerMdp = (body) => req("/auth/mot-de-passe", { method: "POST", body: JSON.stringify(body) });
export const getMoi = () => reqAuth("/moi");
export const lireNotifs = () => reqAuth("/moi/notifications/lues", { method: "POST" });
export const getCarte = () => reqAuth("/moi/carte");
export const getRecu = (id) => reqAuth(`/moi/recus/${id}`);
export const getReclamations = () => reqAuth("/moi/reclamations");
export const envoyerReclamation = (body) => reqAuth("/moi/reclamations", { method: "POST", body: JSON.stringify(body) });
export const changerMdp = (ancien, nouveau) => reqAuth("/moi/mot-de-passe", { method: "POST", body: JSON.stringify({ ancien, nouveau }) });
export const verifierCarte = (token) => req(`/verifier/${encodeURIComponent(token)}`);

// ── Téléconsultation : abonné ──
export const getSpecialites = () => req("/specialites");
export const getMedecins = (sid) => reqAuth(`/moi/medecins${sid ? `?specialite_id=${sid}` : ""}`);
export const getCreneaux = (id) => reqAuth(`/moi/medecins/${id}/creneaux`);
export const demanderRdv = (body) => reqAuth("/moi/rdv", { method: "POST", body: JSON.stringify(body) });
export const getMesRdv = () => reqAuth("/moi/rdv");
export const getRdv = (id) => reqAuth(`/moi/rdv/${id}`);
export const annulerRdv = (id) => reqAuth(`/moi/rdv/${id}/annuler`, { method: "POST" });
export const messageRdv = (id, texte) => reqAuth(`/moi/rdv/${id}/messages`, { method: "POST", body: JSON.stringify({ texte }) });

// ── Médecin (jeton distinct) ──
const CLE_MED = "sc_token_med";
export const jetonMed = () => { try { return sessionStorage.getItem(CLE_MED) || ""; } catch { return ""; } };
export const garderJetonMed = (t) => { try { sessionStorage.setItem(CLE_MED, t); } catch {} };
export const deconnecterMed = () => { try { sessionStorage.removeItem(CLE_MED); } catch {} };
async function reqMed(path, options = {}) {
  let r;
  try { r = await fetch(`${API}/api/sante-connect${path}`, { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${jetonMed()}` } }); }
  catch { throw new Error("Connexion impossible. Vérifiez votre réseau et réessayez."); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { deconnecterMed(); const e = new Error(d.error || "Session expirée."); e.expire = true; throw e; }
  if (!r.ok || d.success === false) { const e = new Error(d.error || d.message || "Une erreur est survenue."); e.interdit = r.status === 403; throw e; }
  return d.data;
}
export const inscrireMedecin = (body) => req("/medecins/inscription", { method: "POST", body: JSON.stringify(body) });
export const connecterMedecin = (email, mot_de_passe) => req("/medecins/connexion", { method: "POST", body: JSON.stringify({ email, mot_de_passe }) });
export const medMoi = () => reqMed("/medecin/moi");
export const medSetDispos = (disponibilites) => reqMed("/medecin/disponibilites", { method: "PUT", body: JSON.stringify({ disponibilites }) });
export const medListeRdv = () => reqMed("/medecin/rdv");
export const medRdv = (id) => reqMed(`/medecin/rdv/${id}`);
export const medRepondre = (id, body) => reqMed(`/medecin/rdv/${id}/repondre`, { method: "POST", body: JSON.stringify(body) });
export const medMessage = (id, texte) => reqMed(`/medecin/rdv/${id}/messages`, { method: "POST", body: JSON.stringify({ texte }) });
export const medCompteRendu = (id, body) => reqMed(`/medecin/rdv/${id}/compte-rendu`, { method: "POST", body: JSON.stringify(body) });
