import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { accueil, initialisation, session } from "./session";
import { Publication } from "./Publication";
import "./style.css";

function App() {
  const [etat, setEtat] = useState<
    "chargement" | "visiteur" | "connecte" | "erreur"
  >("chargement");
  useEffect(() => {
    initialisation
      .then((active) => {
        session.onTokenExpired = () => {
          session.updateToken(30).catch(() => setEtat("visiteur"));
        };
        setEtat(active ? "connecte" : "visiteur");
      })
      .catch(() => setEtat("erreur"));
  }, []);
  const nom = session?.tokenParsed?.preferred_username ?? "Membre";
  return (
    <>
      <header>
        <div className="marque">
          <svg width="36" height="36" viewBox="0 0 32 32" aria-hidden="true">
            <path
              d="M5 15 16 6l11 9M9 12v13h5v-7h4v7h5V12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </svg>
          La Petite Maison de l’Épouvante
        </div>
        {etat === "connecte" && (
          <button
            className="lien"
            onClick={() => session.logout({ redirectUri: accueil })}
          >
            Se déconnecter
          </button>
        )}
      </header>
      <main>
        {etat === "chargement" && <p role="status">Ouverture de la session…</p>}
        {etat === "erreur" && (
          <div role="alert">
            Connexion impossible. <a href="/">Réessayer</a>
          </div>
        )}
        {etat === "visiteur" && (
          <section className="carte entree">
            <h1>Troc et don</h1>
            <p>Connectez-vous pour publier une annonce.</p>
            <button onClick={() => session.login({ redirectUri: accueil })}>
              Se connecter
            </button>
          </section>
        )}
        {etat === "connecte" && (
          <Publication nom={nom} expire={() => setEtat("visiteur")} />
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
