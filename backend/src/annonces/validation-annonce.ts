type Annonce = {
  titre: string;
  description: string;
  type: "Troc" | "Don";
};

type Erreurs = Partial<Record<keyof Annonce, string>>;
type Resultat =
  { valide: true; annonce: Annonce } | { valide: false; erreurs: Erreurs };

export function validerAnnonce(
  saisie: Partial<Record<keyof Annonce, unknown>>,
): Resultat {
  const erreurs: Erreurs = {};
  function champ(nom: keyof Annonce): string {
    const valeur = saisie[nom];
    if (typeof valeur !== "string" || !valeur.trim()) {
      erreurs[nom] = "Champ obligatoire";
      return "";
    }
    return valeur;
  }
  const titre = champ("titre");
  const description = champ("description");
  const { type } = saisie;
  if (type !== "Troc" && type !== "Don") {
    erreurs.type =
      type == null || (typeof type === "string" && !type.trim())
        ? "Champ obligatoire"
        : "Choisissez Troc ou Don";
    return { valide: false, erreurs };
  }
  if (!titre || !description) return { valide: false, erreurs };
  return { valide: true, annonce: { titre, description, type } };
}
