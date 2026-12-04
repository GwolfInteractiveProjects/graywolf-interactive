/**
 * Search titles and descriptions, in one place for every language. Spread last into the
 * translations, so these win over older copies of the same keys elsewhere.
 *
 * The server metadata (the page.tsx files, through lib/seo.ts) and the client (PageShell, HomePage)
 * both read these keys, so the title a crawler sees never changes after hydration.
 *
 * Titles stay under ~60 characters and descriptions around 140–160, the lengths search results
 * show without cutting. Only claims the site itself makes.
 */
export const seoCopy = {
  tr: {
    "meta.title": "G-Wolf Interactive | Mobil Uygulama, SaaS ve Oyun Stüdyosu",
    "meta.description":
      "Türkiye merkezli yazılım stüdyosu G-Wolf Interactive; mobil uygulama, SaaS, mobil oyun ve web ürünlerini fikirden yayına kadar tasarlar, geliştirir ve büyütür.",
    "services.hub.metaTitle": "Mobil, SaaS, Oyun ve Web Hizmetleri | G-Wolf Interactive",
    "services.hub.metaDesc":
      "Mobil uygulama, SaaS, mobil oyun ve web geliştirme. Keşif sonrası sabit kapsamlı teklif, ilk günden sizde olan kaynak kod ve yayın sonrası destek.",
    "about.metaTitle": "Biz Kimiz | G-Wolf Interactive Yazılım Stüdyosu",
    "about.metaDesc":
      "G-Wolf Interactive (Gray Wolf Interactive), Türkiye'de mobil uygulama, SaaS, mobil oyun ve web ürünleri geliştiren küçük, ürün odaklı bir yazılım stüdyosu.",
    "projects.hub.metaTitle": "Projeler ve Vaka Çalışmaları | G-Wolf Interactive",
    "projects.hub.metaDesc":
      "G-Wolf Interactive'in geliştirdiği ve geliştirmeye devam ettiği ürünler: native iOS, SaaS ve mobil oyun projeleri; kapsam, süreç ve kullanılan teknolojiler.",
    "saas.metaTitle": "SaaS Uygulama Geliştirme | G-Wolf Interactive",
    "saas.metaDesc":
      "Multi-tenant platform, abonelik ve faturalama, iç araçlar, pazaryeri ve API-first ürünler. Büyüdükçe yeniden yazılmayan SaaS mimarisi — G-Wolf Interactive.",
    "mobile.metaTitle": "iOS ve Android Uygulama Geliştirme | G-Wolf Interactive",
    "mobile.metaDesc":
      "Native iOS, Android ve cross-platform mobil uygulamalar: tüketici, rezervasyon, sağlık, saha ve marketplace ürünleri, fikirden store yayınına.",
    "game.metaTitle": "Mobil Oyun Geliştirme | G-Wolf Interactive",
    "game.metaDesc":
      "Casual, mid-core, multiplayer ve idle mobil oyunlar; oynanabilir prototip, Unity, live-ops ve monetizasyon. Prototipten soft launch'a — G-Wolf Interactive.",
    "web.metaTitle": "Web Sitesi ve Web Uygulaması Geliştirme | G-Wolf Interactive",
    "web.metaDesc":
      "Kurumsal site, portfolyo, e-ticaret, blog ve web uygulamaları. Hızlı açılan, SEO'ya hazır ve bakımı kolay web ürünleri — G-Wolf Interactive.",
  },
  en: {
    "meta.title": "G-Wolf Interactive | Mobile App, SaaS & Game Studio",
    "meta.description":
      "G-Wolf Interactive is a software studio from Türkiye that designs, builds and grows mobile apps, SaaS products, mobile games and websites, from idea to launch.",
    "services.hub.metaTitle": "Mobile, SaaS, Game & Web Development | G-Wolf Interactive",
    "services.hub.metaDesc":
      "Mobile apps, SaaS, mobile games and web development. A fixed-scope quote after discovery, source code that is yours from day one, and support after launch.",
    "about.metaTitle": "About Us | G-Wolf Interactive Software Studio",
    "about.metaDesc":
      "G-Wolf Interactive (Gray Wolf Interactive) is a small, product-minded software studio in Türkiye building mobile apps, SaaS products, mobile games and websites.",
    "projects.hub.metaTitle": "Projects & Case Studies | G-Wolf Interactive",
    "projects.hub.metaDesc":
      "Products G-Wolf Interactive builds and keeps building: native iOS, SaaS and mobile game projects, with their scope, process and technology.",
    "saas.metaTitle": "SaaS Development | G-Wolf Interactive",
    "saas.metaDesc":
      "Multi-tenant platforms, subscriptions and billing, internal tools, marketplaces and API-first products. SaaS architecture that does not need a rewrite to scale.",
    "mobile.metaTitle": "iOS & Android App Development | G-Wolf Interactive",
    "mobile.metaDesc":
      "Native iOS, Android and cross-platform apps for consumer, booking, health, field and marketplace products, from first idea to store release.",
    "game.metaTitle": "Mobile Game Development | G-Wolf Interactive",
    "game.metaDesc":
      "Casual, mid-core, multiplayer and idle mobile games: playable prototypes, Unity, live-ops and monetization, from prototype to soft launch — G-Wolf Interactive.",
    "web.metaTitle": "Website & Web App Development | G-Wolf Interactive",
    "web.metaDesc":
      "Corporate sites, portfolios, e-commerce, blogs and web apps. Fast, SEO-ready web products that stay easy to maintain — G-Wolf Interactive.",
  },
  de: {
    "meta.title": "G-Wolf Interactive | Studio für Apps, SaaS & Spiele",
    "meta.description":
      "G-Wolf Interactive ist ein Softwarestudio aus der Türkei: Wir konzipieren, entwickeln und skalieren Mobile Apps, SaaS-Produkte, Mobile Games und Websites.",
    "services.hub.metaTitle": "Mobile, SaaS, Games & Web | G-Wolf Interactive",
    "services.hub.metaDesc":
      "Mobile Apps, SaaS, Mobile Games und Webentwicklung. Festpreisangebot nach der Discovery, Quellcode ab dem ersten Tag bei Ihnen und Support nach dem Launch.",
    "about.metaTitle": "Über uns | G-Wolf Interactive Softwarestudio",
    "about.metaDesc":
      "G-Wolf Interactive (Gray Wolf Interactive) ist ein kleines, produktorientiertes Softwarestudio in der Türkei für Mobile Apps, SaaS, Mobile Games und Websites.",
    "projects.hub.metaTitle": "Projekte & Case Studies | G-Wolf Interactive",
    "projects.hub.metaDesc":
      "Produkte, die G-Wolf Interactive baut und weiterentwickelt: native iOS-, SaaS- und Mobile-Game-Projekte mit Umfang, Prozess und Technologie.",
    "saas.metaTitle": "SaaS-Entwicklung | G-Wolf Interactive",
    "saas.metaDesc":
      "Multi-Tenant-Plattformen, Abos und Abrechnung, interne Tools, Marktplätze und API-first-Produkte. SaaS-Architektur, die beim Wachsen nicht neu geschrieben wird.",
    "mobile.metaTitle": "iOS- & Android-App-Entwicklung | G-Wolf Interactive",
    "mobile.metaDesc":
      "Native iOS-, Android- und Cross-Platform-Apps für Consumer, Buchung, Gesundheit, Außendienst und Marktplätze, von der Idee bis zum Store-Release.",
    "game.metaTitle": "Mobile-Game-Entwicklung | G-Wolf Interactive",
    "game.metaDesc":
      "Casual-, Mid-Core-, Multiplayer- und Idle-Games: spielbare Prototypen, Unity, Live-Ops und Monetarisierung, vom Prototyp bis zum Soft Launch.",
    "web.metaTitle": "Website- & Web-App-Entwicklung | G-Wolf Interactive",
    "web.metaDesc":
      "Unternehmensseiten, Portfolios, E-Commerce, Blogs und Web-Apps. Schnelle, SEO-fertige Webprodukte, die leicht zu pflegen bleiben — G-Wolf Interactive.",
  },
  es: {
    "meta.title": "G-Wolf Interactive | Estudio de apps, SaaS y juegos",
    "meta.description":
      "G-Wolf Interactive es un estudio de software de Turquía que diseña, desarrolla y escala apps móviles, productos SaaS, juegos móviles y sitios web.",
    "services.hub.metaTitle": "Apps, SaaS, juegos y web | G-Wolf Interactive",
    "services.hub.metaDesc":
      "Apps móviles, SaaS, juegos móviles y desarrollo web. Presupuesto cerrado tras el discovery, código fuente tuyo desde el primer día y soporte tras el lanzamiento.",
    "about.metaTitle": "Quiénes somos | G-Wolf Interactive",
    "about.metaDesc":
      "G-Wolf Interactive (Gray Wolf Interactive) es un estudio de software pequeño y orientado a producto en Turquía: apps móviles, SaaS, juegos móviles y webs.",
    "projects.hub.metaTitle": "Proyectos y casos | G-Wolf Interactive",
    "projects.hub.metaDesc":
      "Productos que G-Wolf Interactive construye y sigue construyendo: proyectos iOS nativos, SaaS y juegos móviles, con su alcance, proceso y tecnología.",
    "saas.metaTitle": "Desarrollo SaaS | G-Wolf Interactive",
    "saas.metaDesc":
      "Plataformas multi-tenant, suscripciones y facturación, herramientas internas, marketplaces y productos API-first. Arquitectura SaaS que escala sin reescribirse.",
    "mobile.metaTitle": "Desarrollo de apps iOS y Android | G-Wolf Interactive",
    "mobile.metaDesc":
      "Apps nativas iOS, Android y multiplataforma para consumo, reservas, salud, campo y marketplaces, de la idea a la publicación en la store.",
    "game.metaTitle": "Desarrollo de juegos móviles | G-Wolf Interactive",
    "game.metaDesc":
      "Juegos casual, mid-core, multijugador e idle: prototipos jugables, Unity, live-ops y monetización, del prototipo al soft launch — G-Wolf Interactive.",
    "web.metaTitle": "Desarrollo de webs y web apps | G-Wolf Interactive",
    "web.metaDesc":
      "Webs corporativas, portafolios, e-commerce, blogs y web apps. Productos web rápidos, listos para SEO y fáciles de mantener — G-Wolf Interactive.",
  },
} satisfies Record<"tr" | "en" | "de" | "es", Record<string, string>>;
