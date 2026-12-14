import { t } from "@/lib/i18n";
import { getMarket } from "@/lib/market-server";
import { isLogoFrame, marqueeFrames, wallFrames, type WallFrame } from "@/lib/wall";
import type { WallPost } from "@/lib/promos";
import type { Product } from "@/lib/types";
import Link from "next/link";
import { WallImage } from "./WallImage";

function Tile({ frame }: { frame: WallFrame }) {
  const logo = isLogoFrame(frame.image);
  const className = logo ? "bay-wall-item is-logo" : "bay-wall-item";
  const image = <WallImage src={frame.image} alt={frame.caption || "CLACK"} logo={logo} />;
  return frame.href ? (
    <Link href={frame.href} className={className}>
      {image}
    </Link>
  ) : (
    <div className={className}>{image}</div>
  );
}

export async function PhotoWall({ posts, products }: { posts: WallPost[]; products: Product[] }) {
  const { lang } = await getMarket();
  const frames = marqueeFrames(wallFrames(posts, products));
  if (!frames.length) return null;
  const seconds = Math.max(24, frames.length * 2.4);
  const strip = (copy: string) =>
    frames.map((frame, index) => <Tile key={`${copy}-${frame.key}-${index}`} frame={frame} />);
  return (
    <section className="bay-wall" aria-label={t(lang, "wall")}>
      <div className="bay-wall-viewport">
        <div className="bay-wall-track" style={{ ["--wall-duration" as string]: `${seconds}s` }}>
          <div className="bay-wall-set">{strip("a")}</div>
          <div className="bay-wall-set" aria-hidden="true">
            {strip("b")}
          </div>
        </div>
      </div>
    </section>
  );
}
