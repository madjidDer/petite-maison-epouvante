import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import "./style.css";
import { accueil, initialisation, session } from "./session";
function App() {
  const [connexion, setConnexion] = useState<
    "chargement" | "visiteur" | "connecte" | "erreur"
  >("chargement");
  const [etat, setEtat] = useState("Connexion en cours…");
  useEffect(() => {
    initialisation
      .then((active) => setConnexion(active ? "connecte" : "visiteur"))
      .catch(() => setConnexion("erreur"));
    session.onTokenExpired = () => {
      session.updateToken(30).catch(() => setConnexion("visiteur"));
    };
    fetch("/api/health")
      .then(async (r) => {
        if (!r.ok || (await r.json()).status !== "ok") throw Error();
        setEtat("API et base de données disponibles");
      })
      .catch(() =>
        setEtat(
          "Connexion impossible. Vérifiez le démarrage de l’API et de PostgreSQL.",
        ),
      );
  }, []);
  return (
    <main>
      <p>La Petite Maison de l’Épouvante</p>
      <h1>Troc &amp; don</h1>
      {connexion === "chargement" && <p>Ouverture de la session…</p>}
      {connexion === "visiteur" && (
        <button onClick={() => session.login({ redirectUri: accueil })}>
          Se connecter
        </button>
      )}
      {connexion === "connecte" && (
        <>
          <h2>Bienvenue, {session.tokenParsed?.preferred_username}</h2>
          <div>
            {session.hasRealmRole("membre")
              ? "Vous pouvez publier une annonce."
              : "Votre compte permet uniquement la consultation."}
          </div>
          <button onClick={() => session.logout({ redirectUri: accueil })}>
            Se déconnecter
          </button>
        </>
      )}
      {connexion === "erreur" && (
        <div role="alert">
          Connexion impossible. <a href="/">Réessayer</a>
        </div>
      )}
      <footer role="status">{etat}</footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
