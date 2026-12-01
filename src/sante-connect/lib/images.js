// Réduit une image (côté navigateur) pour rester sous les limites d'envoi : ~1000 px, JPEG.
export function reduireImage(file, max = 1000, qualite = 0.7) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp)/.test(file.type)) return reject(new Error("Choisissez une photo (JPEG, PNG ou WebP)."));
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const data = c.toDataURL("image/jpeg", qualite);
      data.length > 320000 ? reject(new Error("Image trop lourde. Reprenez la photo en plus petit.")) : resolve(data);
    };
    img.onerror = () => reject(new Error("Image illisible.")); img.src = url;
  });
}
export const heure = (d) => new Date(d).toLocaleString("fr-FR", { timeZone: "UTC", weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
export const heureSeule = (d) => new Date(d).toLocaleTimeString("fr-FR", { timeZone: "UTC", hour: "2-digit", minute: "2-digit" });
export const jourLong = (d) => new Date(d).toLocaleDateString("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
export const STATUT_RDV = { DEMANDE: "En attente du médecin", CONFIRME: "Confirmé", REFUSE: "Non retenu", ANNULE: "Annulé", TERMINE: "Terminé" };
