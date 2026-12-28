import { getAbout } from "./about";
import { getIdentity } from "./identity";
import { getPackages } from "./packages";
import { getProjects } from "./projects";
import type { Locale, PortfolioContent } from "./types";

export function getPortfolio(locale: Locale): PortfolioContent {
  return {
    identity: getIdentity(locale),
    projects: getProjects(locale),
    packages: getPackages(locale),
    about: getAbout(locale),
  };
}

export type * from "./types";
