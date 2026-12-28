import React from "react";
import { Composition } from "remotion";
import { Episode } from "./Episode";
import { EPISODES } from "./ep";
import scripts from "./scripts.json";
const S = scripts as Record<string, { slug: string; title: string; lines: string[] } | undefined>;

// Props must be plain data, so the composition gets the id and looks the episode up here.
const Show: React.FC<{ id: string }> = ({ id }) => <Episode def={EPISODES.find((e) => e.id === id)!} />;

export const Root: React.FC = () => <>{EPISODES.map((def) => {
  const s = S[def.id]; if (!s) throw new Error(`${def.id} is registered in src/ep/index.ts but is not in src/scripts.json`);
  return <Composition key={def.id} id={`${def.id}-${s.slug}`} component={Show} defaultProps={{ id: def.id }} width={1080} height={1920} fps={60} durationInFrames={Math.max(1, Math.round(def.timing.duration * 60))} />;
})}</>;
