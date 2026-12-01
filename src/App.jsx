import { Routes, Route, Link, NavLink, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Accueil from "./pages/Accueil.jsx";
import Adherer from "./pages/Adherer.jsx";
import Suivi from "./pages/Suivi.jsx";
import Connexion from "./pages/Connexion.jsx";
import Espace from "./pages/Espace.jsx";
import Verifier from "./pages/Verifier.jsx";

function Header() {
  return (
    <header className="top">
      <div className="wrap top-in">
        <Link to="/" className="brand"><img src="/logo.svg" alt="" width="34" height="34" /><span>Awoundjô <b>Santé Connect</b></span></Link>
        <nav className="nav" aria-label="Navigation principale">
          <NavLink to="/espace" className="nav-espace">Mon espace</NavLink>
          <NavLink to="/suivi">Suivre mon abonnement</NavLink>
          <Link to="/adherer" className="btn btn-sm">Adhérer</Link>
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname, hash]);
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/adherer" element={<Adherer />} />
          <Route path="/suivi" element={<Suivi />} />
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/espace" element={<Espace />} />
          <Route path="/verifier/:token" element={<Verifier />} />
          <Route path="*" element={<Accueil />} />
        </Routes>
      </main>
      <footer className="foot"><div className="wrap">Mutuelle Santé Awoundjô — Côte d'Ivoire · Awoundjô Santé Connect</div></footer>
    </>
  );
}
