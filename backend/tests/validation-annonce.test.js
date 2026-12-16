const { validerAnnonce } = require("../dist/annonces/validation-annonce");

const annonce = { titre: "DVD Alien", description: "Bon état", type: "Troc" };

describe("CA-05 — Types autorisés", () => {
  test.each(["Vente", "don", " Troc ", 42, ["Don"]])(
    "refuse le type %j",
    (type) => {
      expect(validerAnnonce({ ...annonce, type })).toEqual({
        valide: false,
        erreurs: { type: "Choisissez Troc ou Don" },
      });
    },
  );
  test("signale aussi le type invalide quand le titre est vide", () => {
    expect(validerAnnonce({ ...annonce, titre: "", type: "Vente" })).toEqual({
      valide: false,
      erreurs: { titre: "Champ obligatoire", type: "Choisissez Troc ou Don" },
    });
  });
});

test.each(["Troc", "Don"])("accepte une annonce de type %s", (type) => {
  const saisie = { ...annonce, type };
  expect(validerAnnonce(saisie)).toEqual({ valide: true, annonce: saisie });
});

describe("CA-04 — Champs obligatoires", () => {
  test.each(["titre", "description", "type"])(
    "signale le champ %s absent",
    (champ) => {
      const saisie = { ...annonce };
      delete saisie[champ];
      expect(validerAnnonce(saisie)).toEqual({
        valide: false,
        erreurs: { [champ]: "Champ obligatoire" },
      });
    },
  );

  test("signale tous les champs vides en une seule fois", () => {
    expect(
      validerAnnonce({ titre: "  ", description: "", type: "\t" }),
    ).toEqual({
      valide: false,
      erreurs: {
        titre: "Champ obligatoire",
        description: "Champ obligatoire",
        type: "Champ obligatoire",
      },
    });
  });
});
