const { validerAnnonce } = require('../dist/annonce');

test('accepte un troc', () => {
  expect(validerAnnonce('DVD', 'Film', 'Troc')).toBe('OK');
});

if (process.env.SCENARIO !== 'couverture') {
  test.each([
    ['DVD', 'Film', 'Don', 'OK'],
    [' ', 'Film', 'Don', 'Titre manquant'],
    ['DVD', '', 'Don', 'Description manquante'],
    ['DVD', 'Film', 'Vente', 'Type invalide'],
  ])('validation de %j / %j / %j', (titre, description, type, attendu) => {
    expect(validerAnnonce(titre, description, type)).toBe(attendu);
  });
}

if (process.env.SCENARIO === 'echec') {
  test('simulation volontaire : une vente serait autorisée', () => {
    expect(validerAnnonce('DVD', 'Film', 'Vente')).toBe('OK');
  });
}
