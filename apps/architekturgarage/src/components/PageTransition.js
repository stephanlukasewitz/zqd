import Footer from "@/components/Footer";

// Seiteninhalt mit Footer. Der eigentliche Übergang läuft über TransitionProvider.
export default function PageTransition({ children }) {
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
