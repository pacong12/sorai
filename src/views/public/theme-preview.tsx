import { PAGE_THEMES, type PageTheme } from "../../domain/themes";
import { Document } from "../layout";
import { SceneCover } from "./scene-cover";

const SAMPLE = { kind: "invitation", occasion: "wedding", title: "Budi & Ani", senderName: "" } as const;
const VIEWER = { recipientName: "Nama Penerima", recipientCode: null, paxQuota: 2 };

/** A theme's cover with sample names. */
export function ThemePreview({ theme, tint }: { theme: PageTheme; tint?: string | undefined }) {
  return (
    <Document title={PAGE_THEMES[theme].label} theme={theme} tint={tint} noindex>
      <main>
        <SceneCover theme={theme} page={SAMPLE} viewer={VIEWER} greeting={{ before: "Kepada Yth.", after: "" }} from="" open="Buka undangan" photoKey={undefined} />
      </main>
    </Document>
  );
}
