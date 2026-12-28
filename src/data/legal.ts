import type { Locale } from "../lib/i18n";
import { SITE } from "./site";

export type LegalPage = "privacy" | "security";
type Section = { title: string; body?: string[]; rows?: [string, string][] };
type Copy = { title: string; intro: string; sections: Section[] };

/** Say only what the code does. tests/browser checks the promises. */
export const LEGAL_UPDATED = "2026-12-27";
const mail = `[${SITE.email}](mailto:${SITE.email})`;

export const LEGAL: Record<LegalPage, Record<Locale, Copy>> = {
  privacy: {
    es: {
      title: "Privacidad",
      intro:
        "No sé quién eres ni quiero averiguarlo. Esta página no tiene cuentas, formularios, anuncios ni herramientas que midan tus visitas.",
      sections: [
        {
          title: "Lo que se queda en tu navegador",
          body: [
            "Tres datos, y solo si los usas. El idioma viaja con cada visita para abrir la página correcta. Los otros dos nunca salen de tu equipo.",
          ],
          rows: [
            ["El idioma que elegiste", "Una cookie llamada `lang`, por un año"],
            ["Día o noche", "`modo`, en el almacenamiento del navegador"],
            [
              "Las estrellas que encontraste",
              "`cielo`, en el almacenamiento del navegador",
            ],
          ],
        },
        {
          title: "Lo que ve el servidor",
          body: [
            "La página está alojada en Vercel. Para entregártela, Vercel recibe tu dirección IP y los datos normales de una solicitud, como el navegador y la dirección que pediste. Los trata según [su política](https://vercel.com/legal/privacy-policy).",
            "Las letras, las imágenes y el código salen de este mismo dominio. No se carga nada de terceros.",
          ],
        },
        {
          title: "Si me escribes",
          body: [
            `Tu correo llega a ${mail} y lo uso para contestarte. No lo sumo a ninguna lista. Si quieres que lo borre, pídemelo por ahí mismo.`,
            "Los enlaces a LinkedIn, GitHub y npm te llevan a sitios con sus propias reglas.",
          ],
        },
        {
          title: "Lo que muestran los casos",
          body: [
            "Las demos usan personas inventadas. Las capturas tienen los datos personales tapados.",
          ],
        },
      ],
    },
    en: {
      title: "Privacy",
      intro:
        "I don't know who you are and I'm not trying to find out. This site has no accounts, no forms, no ads and nothing that measures your visits.",
      sections: [
        {
          title: "What stays in your browser",
          body: [
            "Three things, and only if you use them. The language travels with each visit so the right page opens. The other two never leave your device.",
          ],
          rows: [
            ["The language you chose", "A cookie called `lang`, for one year"],
            ["Day or night", "`modo`, in your browser's storage"],
            ["The stars you found", "`cielo`, in your browser's storage"],
          ],
        },
        {
          title: "What the server sees",
          body: [
            "The site is hosted on Vercel. To deliver it to you, Vercel receives your IP address and the usual details of a request, such as your browser and the address you asked for. It handles them under [its own policy](https://vercel.com/legal/privacy-policy).",
            "Fonts, images and code come from this same domain. Nothing is loaded from third parties.",
          ],
        },
        {
          title: "If you write to me",
          body: [
            `Your email reaches ${mail} and I use it to answer you. I don't add it to any list. If you want me to delete it, ask me right there.`,
            "Links to LinkedIn, GitHub and npm take you to sites with their own rules.",
          ],
        },
        {
          title: "What the case studies show",
          body: [
            "The demos use made-up people. The screenshots have personal data covered.",
          ],
        },
      ],
    },
  },
  security: {
    es: {
      title: "Seguridad",
      intro:
        "La manera más barata de cuidar un dato es no tenerlo. Aquí no hay base de datos, sesiones ni panel de administración que atacar.",
      sections: [
        {
          title: "Cómo está hecha",
          body: [
            "Son archivos estáticos. Cada página declara, con una huella, qué código propio puede ejecutar; el navegador bloquea cualquier otro. Tampoco se puede incrustar dentro de otro sitio ni pedir tu cámara, tu micrófono o tu ubicación.",
          ],
        },
        {
          title: "Si encuentras una falla",
          body: [
            `Escríbeme a ${mail} con los pasos para repetirla y qué permitiría hacer. Dame tiempo para corregirla antes de publicarla. Si quieres, te doy crédito.`,
            "No hay recompensa en dinero. Tampoco voy a perseguir a quien investigue de buena fe este dominio sin interrumpirlo ni tocar datos ajenos.",
          ],
        },
        {
          title: "Qué queda fuera",
          body: [
            "Las pruebas de saturación, el correo engañoso y los servicios de otros, como Vercel o GitHub. Los productos de mis clientes tampoco: de esos no puedo autorizar pruebas.",
            "El archivo para herramientas está en [/.well-known/security.txt](/.well-known/security.txt).",
          ],
        },
      ],
    },
    en: {
      title: "Security",
      intro:
        "The cheapest way to protect a piece of data is not to have it. There is no database here, no sessions and no admin panel to attack.",
      sections: [
        {
          title: "How it is built",
          body: [
            "It is static files. Each page declares, with a fingerprint, which of its own code may run; the browser blocks anything else. It also can't be embedded in another site or ask for your camera, microphone or location.",
          ],
        },
        {
          title: "If you find a flaw",
          body: [
            `Write to me at ${mail} with the steps to repeat it and what it would allow. Give me time to fix it before you publish it. I'll credit you if you want.`,
            "There is no cash reward. I also won't go after anyone who researches this domain in good faith without disrupting it or touching other people's data.",
          ],
        },
        {
          title: "What is out of scope",
          body: [
            "Load testing, phishing, and other companies' services, such as Vercel or GitHub. My clients' products too: I can't authorize testing on those.",
            "The file for tools is at [/.well-known/security.txt](/.well-known/security.txt).",
          ],
        },
      ],
    },
  },
};
