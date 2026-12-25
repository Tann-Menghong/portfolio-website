import type { Metadata } from "next";
import { WordingSettings } from "@/admin/settings/wording";
import type { Option } from "@/lib/content/fields";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";

export const metadata: Metadata = { title: "Wording" };

const LANGUAGES = [
  "ar", "bg", "bn", "ca", "cs", "da", "de", "el", "en", "en-GB", "es", "es-MX", "et", "fa", "fi", "fil", "fr", "fr-CA", "he", "hi", "hr", "hu",
  "hy", "id", "is", "it", "ja", "ka", "kk", "km", "ko", "lo", "lt", "lv", "mn", "ms", "my", "nb", "ne", "nl", "pa", "pl", "ps", "pt", "pt-BR",
  "ro", "ru", "si", "sk", "sl", "sq", "sr", "sv", "sw", "ta", "te", "th", "tr", "uk", "ur", "uz", "vi", "zh-CN", "zh-HK", "zh-TW",
];

/** Names are worked out here, because the server and the browser may know different ones. */
function languageOptions(current: string): Option[] {
  const names = new Intl.DisplayNames(["en"], { type: "language" });
  return [...new Set([...LANGUAGES, current])]
    .map((value) => ({ value, label: names.of(value) ?? value }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

function timeZoneOptions(current: string): Option[] {
  const zones = [...new Set([...Intl.supportedValuesOf("timeZone"), ...(current ? [current] : [])])].sort();
  return [{ value: "", label: "UTC" }, ...zones.map((value) => ({ value, label: value.replace(/_/g, " ").replace(/\//g, ", ") }))];
}

export default async function WordingPage() {
  await requireOwner();
  const { labels, seo } = await getSite();
  return <WordingSettings labels={labels} seo={seo} languages={languageOptions(seo.language)} timeZones={timeZoneOptions(seo.timeZone)} />;
}
