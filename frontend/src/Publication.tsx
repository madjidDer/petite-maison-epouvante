import { useState, useEffect, useRef, type FormEvent } from "react";
import { session } from "./session";

const messages = {
  titre: "Renseignez le titre.",
  description: "Renseignez la description.",
  type: "Choisissez Troc ou Don.",
};
type Champ = keyof typeof messages;
type Erreurs = Partial<Record<Champ, string>>;

export function Publication({
  nom,
  expire,
}: {
  nom: string;
  expire: () => void;
}) {
  const [vue, setVue] = useState<"espace" | "formulaire" | "confirmation">(
    "espace",
  );
  const [annonce, setAnnonce] = useState({
    titre: "",
    description: "",
    type: "",
  });
  const [erreurs, setErreurs] = useState<Erreurs>({});
  const [alerte, setAlerte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [vue]);
  function espace() {
    setVue("espace");
    setAnnonce({ titre: "", description: "", type: "" });
    setErreurs({});
    setAlerte("");
  }
  function modifier(champ: Champ, valeur: string) {
    setAnnonce({ ...annonce, [champ]: valeur });
    setErreurs({ ...erreurs, [champ]: undefined });
  }
  function signaler(problemes: Erreurs) {
    setErreurs(problemes);
    const premier = Object.keys(problemes)[0];
    requestAnimationFrame(() => document.getElementById(premier)?.focus());
  }
  async function publier(event: FormEvent) {
    event.preventDefault();
    if (envoi) return;
    setAlerte("");
    const problemes: Erreurs = {};
    for (const champ of Object.keys(messages) as Champ[]) {
      if (!annonce[champ].trim()) problemes[champ] = messages[champ];
    }
    if (Object.keys(problemes).length) return signaler(problemes);
    setEnvoi(true);
    try {
      try {
        await session.updateToken(30);
      } catch {
        return expire();
      }
      const response = await fetch("/api/annonces", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.token,
        },
        body: JSON.stringify(annonce),
      });
      if (response.status === 201) setVue("confirmation");
      else if (response.status === 401) expire();
      else if (response.status === 403)
        setAlerte("Votre compte ne permet pas de publier.");
      else if (response.status === 400)
        signaler((await response.json()).erreurs);
      else
        setAlerte("La publication a échoué. Réessayez dans quelques instants.");
    } catch {
      setAlerte(
        "Impossible de confirmer la publication. Vérifiez votre connexion.",
      );
    } finally {
      setEnvoi(false);
    }
  }
  if (vue === "espace")
    return (
      <>
        <h1 ref={heading} tabIndex={-1}>
          Espace membre
        </h1>
        <p>Bienvenue, {nom}</p>
        <section className="carte">
          <h2>Troc et don</h2>
          {session.hasRealmRole("membre") ? (
            <>
              <p>Vous souhaitez échanger ou donner un objet ?</p>
              <button onClick={() => setVue("formulaire")}>
                Nouvelle annonce
              </button>
            </>
          ) : (
            <p>Votre compte permet uniquement la consultation.</p>
          )}
        </section>
      </>
    );
  if (vue === "confirmation")
    return (
      <section className="carte">
        <h1 ref={heading} tabIndex={-1}>
          <span className="succes" aria-hidden="true">
            ✓
          </span>
          Annonce publiée
        </h1>
        <p>Votre annonce a bien été publiée dans l’espace Troc et don.</p>
        <article>
          <span>{annonce.type}</span>
          <h2>{annonce.titre}</h2>
          <p>{annonce.description}</p>Publié par {nom}
        </article>
        <button onClick={espace}>Retour à l’espace membre</button>
      </section>
    );
  function attributs(champ: Champ) {
    return {
      required: true,
      "aria-invalid": !!erreurs[champ],
      "aria-describedby": erreurs[champ] ? "erreur-" + champ : undefined,
    };
  }
  function erreur(champ: Champ) {
    return (
      erreurs[champ] && (
        <div role="alert" id={"erreur-" + champ}>
          {erreurs[champ]}
        </div>
      )
    );
  }
  return (
    <>
      <button className="lien" disabled={envoi} onClick={espace}>
        ‹ Espace membre
      </button>
      <h1 ref={heading} tabIndex={-1}>
        Publier une annonce
      </h1>
      <p>Tous les champs sont obligatoires.</p>
      <form onSubmit={publier} noValidate>
        <label htmlFor="titre">Titre de l’annonce</label>
        <input
          id="titre"
          {...attributs("titre")}
          readOnly={envoi}
          value={annonce.titre}
          onChange={(e) => modifier("titre", e.target.value)}
        />
        {erreur("titre")}
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          rows={4}
          {...attributs("description")}
          readOnly={envoi}
          value={annonce.description}
          onChange={(e) => modifier("description", e.target.value)}
        />
        {erreur("description")}
        <fieldset disabled={envoi}>
          <legend>Type d’annonce</legend>
          <div className="choix">
            {["Troc", "Don"].map((type) => (
              <label key={type}>
                <input
                  type="radio"
                  name="type"
                  id={type === "Troc" ? "type" : "don"}
                  value={type}
                  checked={annonce.type === type}
                  onChange={() => modifier("type", type)}
                  {...attributs("type")}
                />
                <span>
                  {type}
                  <small>
                    {type === "Troc"
                      ? "Échanger cet objet"
                      : "Offrir cet objet"}
                  </small>
                </span>
              </label>
            ))}
          </div>
          {erreur("type")}
        </fieldset>
        {alerte && <p role="alert">{alerte}</p>}
        <div className="actions">
          <button disabled={envoi}>
            {envoi ? "Envoi…" : "Publier l’annonce"}
          </button>
          <button
            type="button"
            className="secondaire"
            disabled={envoi}
            onClick={espace}
          >
            Annuler
          </button>
        </div>
      </form>
    </>
  );
}
