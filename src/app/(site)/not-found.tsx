import { getContext } from "@/server/context";
import { NamePoster } from "@/site/art/art";
import { SmartLink } from "@/site/ui/parts";

export default async function NotFound() {
  const { site, pairs } = await getContext();
  const { labels } = site;
  return (
    <div className="missing">
      <div className="missing-text">
        <h1 className="display">{labels.notFoundTitle}</h1>
        <p className="lead">{labels.notFoundText}</p>
        <SmartLink href="/" className="btn">
          {labels.notFoundLink}
        </SmartLink>
      </div>
      <NamePoster name="404" pairs={pairs} />
    </div>
  );
}
