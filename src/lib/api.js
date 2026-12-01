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
