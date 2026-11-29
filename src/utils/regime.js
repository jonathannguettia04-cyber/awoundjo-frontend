// src/utils/regime.js
// ─────────────────────────────────────────────────────────────
//  Régime d'un adhérent (2027) :
//    "BASIQUE"      → Awoundjô Social : téléconsultation + pharmacies uniquement
//    "GESTIONNAIRE" → Novelia / Vitalis : accès complet au réseau de soins
//    "LEGACY"       → avant le 1er janvier 2027 : comportement actuel, rien ne change
//
//  Source de vérité : le serveur (GET /api/client/regime, vue SQL client_regime).
//  Tant que le serveur ne l'envoie pas, on applique la règle de date :
//  à partir du 01/01/2027, tout client non GESTIONNAIRE est BASIQUE.
//
//  Test avant le 1er janvier, dans la console du navigateur :
//    localStorage.setItem("regime_preview", "BASIQUE")   // ou "GESTIONNAIRE"
//    localStorage.removeItem("regime_preview")           // retour à la normale
// ─────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

export const REGIME_BASIQUE_DEBUT = new Date("2027-01-01T00:00:00");

export function getRegime(client) {
  try {
    const preview = localStorage.getItem("regime_preview");
    if (preview === "BASIQUE" || preview === "GESTIONNAIRE") return preview;
  } catch { /* ignore */ }
  if (client?.regime === "GESTIONNAIRE") return "GESTIONNAIRE";
  if (client?.regime === "BASIQUE") return "BASIQUE";
  return Date.now() >= REGIME_BASIQUE_DEBUT.getTime() ? "BASIQUE" : "LEGACY";
}

// Types d'établissements accessibles selon le régime
export function allowedProviderTypes(regime) {
  return regime === "BASIQUE" ? ["pharmacy"] : null; // null = tous
}

// Hook : démarre avec la règle de date, puis se cale sur la réponse du serveur
export function useRegime(client) {
  const [regime, setRegime] = useState(() => {
    try { return localStorage.getItem("regime_preview") ? getRegime(client) : (localStorage.getItem("client_regime") || getRegime(client)); }
    catch { return getRegime(client); }
  });

  useEffect(() => {
    try { if (localStorage.getItem("regime_preview")) return; } catch { /* ignore */ }
    const token = (() => { try { return localStorage.getItem("client_token"); } catch { return null; } })();
    if (!token) return;
    fetch(`${API_BASE}/api/client/regime`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        const rg = d?.data?.regime;
        if (rg === "BASIQUE" || rg === "GESTIONNAIRE" || rg === "LEGACY") {
          setRegime(rg);
          try { localStorage.setItem("client_regime", rg); } catch { /* ignore */ }
        }
      })
      .catch(() => { /* on garde la règle de date */ });
  }, []);

  return regime;
}

// Liste des établissements filtrée côté serveur selon le régime du client
export async function fetchClientNetwork() {
  const token = localStorage.getItem("client_token");
  const r = await fetch(`${API_BASE}/api/client/network`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error("network");
  return r.json();
}
