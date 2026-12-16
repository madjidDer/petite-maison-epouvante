import Keycloak from "keycloak-js";

export const session = new Keycloak({
  url: "http://127.0.0.1:8080",
  realm: "pme",
  clientId: "pme-web",
});

export const accueil = window.location.origin + "/";
export const initialisation = session.init({
  onLoad: "check-sso",
  pkceMethod: "S256",
  checkLoginIframe: false,
});
