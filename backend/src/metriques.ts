import { Counter, Histogram, Registry } from "@prometheus-io/client";
import type { IncomingMessage, ServerResponse } from "node:http";

export class Metriques {
  readonly registre = new Registry();
  private readonly demandes = new Counter({
    name: "pme_publications_total",
    help: "Tentatives de publication par code HTTP ou interruption.",
    labelNames: ["code"],
    registers: [this.registre],
  });
  private readonly duree = new Histogram({
    name: "pme_publication_seconds",
    help: "Temps serveur des publications réussies.",
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 5, 10],
    registers: [this.registre],
  });

  observer(req: IncomingMessage, res: ServerResponse, suite: () => void) {
    if (
      req.method === "POST" &&
      /^\/api\/annonces\/?(?:\?|$)/i.test(req.url ?? "")
    ) {
      const debut = performance.now();
      const interruption = () => this.demandes.inc({ code: "interrompu" });
      const fin = () => {
        res.off("close", fermeture);
        this.demandes.inc({ code: String(res.statusCode) });
        if (res.statusCode === 201)
          this.duree.observe((performance.now() - debut) / 1000);
      };
      const fermeture = () => {
        res.off("finish", fin);
        interruption();
      };
      res.once("finish", fin);
      res.once("close", fermeture);
    }
    suite();
  }
}
