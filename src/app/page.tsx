import { business, siteUrl } from "@/data/business";
import { services } from "@/data/services";
import { fullAddress } from "@/lib/maps";
import { Header } from "@/components/ui/Header";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { RoomSection } from "@/components/room/RoomSection";
import { MiniPlayer } from "@/components/music/MiniPlayer";
import { ModalsRoot } from "@/components/modals/ModalsRoot";
import { Services } from "@/components/sections/Services";
import { Gallery } from "@/components/sections/Gallery";
import { Barber } from "@/components/sections/Barber";
import { Location } from "@/components/sections/Location";
import { Faq } from "@/components/sections/Faq";
import { Footer } from "@/components/sections/Footer";

const DAY_SCHEMA = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** JSON-LD BarberShop solo con los datos confirmados. */
function jsonLd() {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BarberShop",
    name: business.name,
    alternateName: business.brand,
    url: siteUrl,
    image: `${siteUrl}/og.jpg`,
    logo: `${siteUrl}/marca/logo-256.png`,
  };
  if (business.whatsapp) data.telephone = `+${business.whatsapp}`;
  if (fullAddress)
    data.address = {
      "@type": "PostalAddress",
      streetAddress: business.address,
      addressLocality: business.city,
    };
  if (business.hours) {
    data.openingHoursSpecification = Object.entries(business.hours)
      .filter(([, h]) => h)
      .map(([d, h]) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: DAY_SCHEMA[Number(d)],
        opens: h?.open,
        closes: h?.close,
      }));
  }
  const priced = services.filter((s) => s.price !== null);
  if (priced.length) {
    data.hasOfferCatalog = {
      "@type": "OfferCatalog",
      name: "Servicios",
      itemListElement: priced.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.name },
        price: s.price,
        priceCurrency: "COP",
      })),
    };
  }
  const sameAs = [
    business.instagram && `https://instagram.com/${business.instagram}`,
    business.tiktok && `https://www.tiktok.com/@${business.tiktok}`,
  ].filter(Boolean);
  if (sameAs.length) data.sameAs = sameAs;
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd() }} />
      <Header />
      <main id="contenido">
        <RoomSection />
        <Services />
        <Gallery />
        <Barber />
        <Location />
        <Faq />
      </main>
      <Footer />
      <MiniPlayer />
      <WhatsAppButton />
      <ModalsRoot />
    </>
  );
}
