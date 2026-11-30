export const API = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");
export const CONTACT = {
  phone: import.meta.env.VITE_CONTACT_PHONE || "",
  whatsapp: import.meta.env.VITE_CONTACT_WHATSAPP || "",
  email: import.meta.env.VITE_CONTACT_EMAIL || "",
  adresse: import.meta.env.VITE_CONTACT_ADRESSE || "",
};
export const fcfa = (n) => new Intl.NumberFormat("fr-FR").format(n).replace(/[  ]/g, " ") + " FCFA";
export const jour = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "—");
