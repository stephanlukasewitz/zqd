import { LEGAL, LegalText } from "@zqd/legal";
import LegalPage from "@/components/legal/LegalPage";
import { pageMeta } from "@/i18n/meta";
import { getDict, getLang } from "@/i18n/server";

export async function generateMetadata() {
  const d = await getDict();
  return { ...pageMeta(await getLang(), "/datenschutz", { title: d.meta.privacy.title }), robots: { index: false } };
}

// Text für alle Websites gemeinsam: packages/legal (im Admin unter „Für alle Websites“ bearbeitbar)
export default async function Datenschutz() {
  const d = await getDict();
  return (
    <LegalPage title={d.meta.privacy.heading} legal>
      <LegalText md={LEGAL.datenschutz} />
    </LegalPage>
  );
}
