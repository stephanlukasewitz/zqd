import TLink from "@/components/TLink";
import LegalPage from "@/components/legal/LegalPage";
import { localize } from "@/i18n/config";
import { getDict, getLang } from "@/i18n/server";

export default async function NotFound() {
  const d = await getDict();
  const lang = await getLang();
  return (
    <LegalPage title={d.notFound.title}>
      <p>{d.notFound.text}</p>
      <p>
        <TLink href={localize("/", lang)} className="tlink">
          {d.notFound.home} <span className="arrow">→</span>
        </TLink>
      </p>
    </LegalPage>
  );
}
