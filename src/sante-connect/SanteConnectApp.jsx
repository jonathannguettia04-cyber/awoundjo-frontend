import { Routes, Route, Link, NavLink, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Accueil from "./pages/Accueil.jsx";
import Adherer from "./pages/Adherer.jsx";
import Suivi from "./pages/Suivi.jsx";
import Connexion from "./pages/Connexion.jsx";
import Espace from "./pages/Espace.jsx";
import Verifier from "./pages/Verifier.jsx";
import MedecinAcces from "./pages/MedecinAcces.jsx";
import MedecinEspace from "./pages/MedecinEspace.jsx";
import { p } from "./lib/config";
import logo from "./logo.svg";
import "./sante-connect.css";

function Header() {
  return (
    <header className="top">
      <div className="wrap top-in">
        <Link to={p("/")} className="brand"><img src={logo} alt="" width="34" height="34" /><span>Awoundjô <b>Santé Connect</b></span></Link>
        <nav className="nav" aria-label="Navigation principale">
          <NavLink to={p("/espace")} className="nav-espace">Mon espace</NavLink>
          <NavLink to={p("/suivi")}>Suivre mon abonnement</NavLink>
          <Link to={p("/adherer")} className="btn btn-sm">Adhérer</Link>
        </nav>
      </div>
    </header>
  );
}

// Module « Awoundjô Santé Connect » intégré au site : monté sur /sante-connect/*
export default function SanteConnectApp() {
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname, hash]);
  // Polices : chargées sans bloquer l'affichage (repli sur les polices du système si le réseau les bloque)
  useEffect(() => {
    if (document.getElementById("sc-fonts")) return;
    const l = document.createElement("link");
    l.id = "sc-fonts"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Figtree:wght@400;500;600;700&display=swap";
    document.head.appendChild(l);
  }, []);
  useEffect(() => {
    const avant = document.title;
    document.title = "Awoundjô Santé Connect";
    return () => { document.title = avant; };
  }, []);
  return (
    <div className="sc-app">
      <Header />
      <main>
        <Routes>
          <Route index element={<Accueil />} />
          <Route path="adherer" element={<Adherer />} />
          <Route path="suivi" element={<Suivi />} />
          <Route path="connexion" element={<Connexion />} />
          <Route path="espace" element={<Espace />} />
          <Route path="verifier/:token" element={<Verifier />} />
          <Route path="medecin" element={<MedecinAcces />} />
          <Route path="medecin/espace" element={<MedecinEspace />} />
          <Route path="*" element={<Accueil />} />
        </Routes>
      </main>
      <footer className="foot"><div className="wrap">Mutuelle Santé Awoundjô — Côte d'Ivoire · Awoundjô Santé Connect · <Link to={p("/medecin")}>Espace médecin</Link></div></footer>
    </div>
  );
}
