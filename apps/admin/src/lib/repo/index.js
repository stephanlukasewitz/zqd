import "server-only";
import { cache } from "react";
import { createGitHubRepo } from "./github";
import { createLocalRepo } from "./local";

// Eine Instanz je Anfrage und Website (der gelesene Stand bleibt innerhalb einer Anfrage gleich).
// Jede Website hat ihren eigenen Entwurfs-Branch.
const forDraft = cache((draft) => (process.env.CONTENT_BACKEND === "local" ? createLocalRepo() : createGitHubRepo(draft)));
export const getRepo = (site) => forDraft(site?.draft || null);
