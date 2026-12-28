import type { APIRoute } from "astro";
import { feed } from "../lib/feed";

// The address readers already follow. It has always been in English.
export const GET: APIRoute = () => feed("en", "/feed.xml");
