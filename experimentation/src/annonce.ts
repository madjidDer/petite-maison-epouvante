export function validerAnnonce(titre: string, description: string, type: string) {
  if (!titre.trim()) return 'Titre manquant';
  if (!description.trim()) return 'Description manquante';
  if (type !== 'Troc' && type !== 'Don') return 'Type invalide';
  return 'OK';
}
