import { LEGAL, LegalText } from "@zqd/legal";
import LegalPage from "@/components/legal/LegalPage";
import { pageMeta } from "@/i18n/meta";
import { getDict, getLang } from "@/i18n/server";

export async function generateMetadata() {
  const d = await getDict();
  return pageMeta(await getLang(), "/impressum", { title: d.meta.imprint.title });
}

// Text für alle Websites gemeinsam: packages/legal (im Admin unter „Für alle Websites“ bearbeitbar)
export default async function Impressum() {
  const d = await getDict();
  return (
    <LegalPage title={d.meta.imprint.title} legal>
      <LegalText md={LEGAL.impressum} />
    </LegalPage>
  );
}
