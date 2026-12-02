import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { getCarte } from "../lib/api";
import { jour, BASE } from "../lib/config";
import logoIcone from "../assets/logo-icone.png";

const L = 1011, H = 638; // format carte bancaire, 300 dpi

function charger(src) {
  return new Promise((res) => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}
function arrondi(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

async function dessiner(canvas, c) {
  try { await Promise.all([document.fonts.load("700 40px Outfit"), document.fonts.load("500 24px Figtree"), document.fonts.load("700 26px Figtree")]); } catch { /* polices du système en secours */ }
  const g = canvas.getContext("2d");
  const fond = g.createLinearGradient(0, 0, L, H);
  fond.addColorStop(0, "#0A3D62"); fond.addColorStop(1, "#137A51");
  arrondi(g, 0, 0, L, H, 36); g.fillStyle = fond; g.fill();
  g.save(); arrondi(g, 0, 0, L, H, 36); g.clip();
  g.fillStyle = "rgba(200,162,74,.9)"; g.fillRect(0, 150, L, 6);
  g.restore();

  g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
  const logo = await charger(logoIcone);
  if (logo) g.drawImage(logo, 48, 34, 74 * (logo.width / logo.height), 74);
  const dx = logo ? 48 + 74 * (logo.width / logo.height) + 18 : 48;
  g.font = "700 40px Outfit, Figtree, sans-serif"; g.fillText("Awoundjô Santé Connect", dx, 80);
  g.font = "500 24px Figtree, Arial, sans-serif"; g.fillStyle = "#CFE3F1"; g.fillText("Mutuelle Santé Awoundjô — Carte d'adhérent", dx, 112);

  const photo = await charger(c.photo);
  g.save(); arrondi(g, 48, 196, 190, 230, 18); g.clip();
  if (photo) { const k = Math.max(190 / photo.width, 230 / photo.height); g.drawImage(photo, 48 + (190 - photo.width * k) / 2, 196 + (230 - photo.height * k) / 2, photo.width * k, photo.height * k); }
  else { g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(48, 196, 190, 230); }
  g.restore();

  g.fillStyle = "#fff"; g.font = "700 38px Figtree, Arial, sans-serif";
  let nom = `${c.prenoms} ${c.nom}`.toUpperCase();
  while (g.measureText(nom).width > 440 && g.font.includes("38px")) { g.font = g.font.replace("38px", "30px"); }
  g.fillText(nom, 268, 232);
  g.font = "500 26px Figtree, Arial, sans-serif"; g.fillStyle = "#CFE3F1"; g.fillText("N° d'adhérent", 268, 288);
  g.fillStyle = "#fff"; g.font = "700 34px Outfit, Figtree, sans-serif"; g.fillText(c.numero, 268, 330);
  g.font = "500 24px Figtree, Arial, sans-serif"; g.fillStyle = "#CFE3F1";
  g.fillText(c.date_debut ? `Du ${jour(c.date_debut)} au ${jour(c.date_fin)}` : "Couverture non encore activée", 268, 386);

  const actif = c.statut === "ACTIF";
  g.fillStyle = actif ? "#1E9E6A" : c.statut === "EXPIRE" ? "#B42318" : "#C8A24A";
  arrondi(g, 268, 408, 230, 52, 26); g.fill();
  g.fillStyle = actif || c.statut === "EXPIRE" ? "#fff" : "#3B2D05"; g.font = "700 26px Figtree, Arial, sans-serif";
  g.fillText(actif ? "ACTIF" : c.statut === "EXPIRE" ? "EXPIRÉ" : "NON ACTIVÉ", 292, 444);

  const url = `${window.location.origin}${BASE}/verifier/${c.qr_token}`;
  const qr = await charger(await QRCode.toDataURL(url, { margin: 1, width: 300, errorCorrectionLevel: "M" }));
  g.fillStyle = "#fff"; arrondi(g, 690, 190, 272, 272, 18); g.fill();
  if (qr) g.drawImage(qr, 700, 200, 252, 252);
  g.fillStyle = "#CFE3F1"; g.font = "500 20px Figtree, Arial, sans-serif"; g.textAlign = "center";
  g.fillText("Scannez pour vérifier les droits", 826, 496); g.textAlign = "left";
  g.fillStyle = "rgba(255,255,255,.7)"; g.font = "500 20px Figtree, Arial, sans-serif";
  g.fillText("Aucune information médicale n'est contenue dans ce QR code.", 48, 590);
}

export default function CarteNumerique() {
  const ref = useRef(null);
  const [c, setC] = useState(null); const [erreur, setErreur] = useState("");
  useEffect(() => { getCarte().then(setC).catch((e) => setErreur(e.message)); }, []);
  useEffect(() => { if (c && ref.current) dessiner(ref.current, c).catch(() => setErreur("Impossible de dessiner la carte.")); }, [c]);

  function telecharger() {
    const a = document.createElement("a");
    a.href = ref.current.toDataURL("image/png"); a.download = `carte-${c.numero}.png`; a.click();
  }
  if (erreur) return <p className="erreur" role="alert">{erreur}</p>;
  if (!c) return <p>Chargement de la carte…</p>;
  return (
    <div>
      <canvas ref={ref} width={L} height={H} className="carte" role="img" aria-label={`Carte d'adhérent de ${c.prenoms} ${c.nom}, statut ${c.statut}`} />
      {c.statut !== "ACTIF" && <p className="info">Votre carte devient « ACTIF » dès la confirmation du premier versement de 17 500 FCFA.</p>}
      <button className="btn bloc" onClick={telecharger}>Télécharger ma carte (image)</button>
    </div>
  );
}
