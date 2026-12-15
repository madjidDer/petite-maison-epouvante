import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import "./style.css";
function App() {
  const [etat, setEtat] = useState("Connexion en cours…");
  useEffect(() => {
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
      <div role="status">{etat}</div>
      <button onClick={() => location.reload()}>Vérifier la connexion</button>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
