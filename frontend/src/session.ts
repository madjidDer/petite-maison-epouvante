import Keycloak from "keycloak-js";

async function chargerConfiguration() {
  const reponse = await fetch("/config.json", { cache: "no-store" });
  if (!reponse.ok) throw new Error("Configuration indisponible");
  const { keycloakUrl } = await reponse.json();
  if (!keycloakUrl) throw new Error("Adresse Keycloak manquante");
  return new Keycloak({ url: keycloakUrl, realm: "pme", clientId: "pme-web" });
}

export let session: Keycloak;

export const accueil = window.location.origin + "/";
export const initialisation = chargerConfiguration().then((client) => {
  session = client;
  return client.init({
    onLoad: "check-sso",
    pkceMethod: "S256",
    checkLoginIframe: false,
  });
});
