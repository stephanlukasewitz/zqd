import Link from "next/link";
import { notFound } from "next/navigation";
import { getSite } from "@/lib/sites";
import { logout } from "../../actions";
import Nav from "@/components/Nav";
import DraftBar from "@/components/DraftBar";

export default async function SiteLayout({ children, params }) {
  const { site: id } = await params;
  const site = getSite(id);
  if (!site) notFound();
  return (
    <div className="shell">
      <aside className="side">
        <Link href="/" className="brand">
          {site.name}
          <span className="dot">.</span>
        </Link>
        <Nav site={site.id} sections={site.sections} />
        <form action={logout} className="foot">
          <button className="btn ghost sm">Abmelden</button>
        </form>
      </aside>
      <div className="main">
        <DraftBar site={site.id} />
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
