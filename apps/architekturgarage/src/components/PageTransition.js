import { ViewTransition } from "react";
import Footer from "@/components/Footer";

// Seitenübergang: Die alte Seite rückt nach oben, wird kleiner und blasser,
// die neue wischt von unten herein (angelehnt an „Async Page Transitions“, Codrops).
// Der Footer gehört mit zur Seite, damit er mitwandert.
// Nur bei Navigation über TLink (Übergangstyp „page“), nicht bei Zurück/Vor im Browser.
export default function PageTransition({ children }) {
  return (
    <ViewTransition
      enter={{ page: "page-in", default: "none" }}
      exit={{ page: "page-out", default: "none" }}
      default="none"
    >
      <div>
        {children}
        <Footer />
      </div>
    </ViewTransition>
  );
}
