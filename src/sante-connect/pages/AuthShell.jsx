import logoComplet from "../assets/logo-complet.png";

// Mise en page des pages de connexion : panneau de marque à gauche, formulaire à droite
export default function AuthShell({ titre, lede, titrePanneau, points, children }) {
  return (
    <div className="auth">
      <aside className="auth-panel">
        <div className="hexmotif" style={{ position: "absolute", inset: 0 }} aria-hidden="true" />
        <div className="logo-badge" style={{ position: "relative" }}><img src={logoComplet} alt="Mutuelle Santé Awoundjô" /></div>
        <h2 style={{ position: "relative" }}>{titrePanneau}</h2>
        <ul style={{ position: "relative" }}>{points.map((x) => <li key={x}>{x}</li>)}</ul>
      </aside>
      <div className="auth-form"><div>
        <h1 style={{ fontSize: "clamp(1.8rem,3.6vw,2.4rem)" }}>{titre}</h1>
        <p className="lede" style={{ color: "var(--gris)" }}>{lede}</p>
        {children}
      </div></div>
    </div>
  );
}
