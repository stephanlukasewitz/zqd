import Link from "next/link";

// Interner Link mit Seitenübergang (siehe PageTransition und globals.css).
export default function TLink(props) {
  return <Link transitionTypes={["page"]} {...props} />;
}
