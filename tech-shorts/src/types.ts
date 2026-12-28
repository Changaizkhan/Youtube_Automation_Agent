import type React from "react";
import type { Timing } from "./kit/timing";
/** How a scene arrives. All are short, so the main prop is on screen from the first frames. */
export type Enter = "punch" | "slide" | "drop" | "none";
export type SceneDef = React.FC | { scene: React.FC; enter?: Enter };
export type EpisodeDef = {
  id: string;
  /** import timing from "../timing/eNN.json" */
  timing: Timing;
  /** exactly one per script line, in order */
  scenes: SceneDef[];
  /** dark glowing look */ neon?: boolean;
  /** progress bar at the top */ progress?: boolean;
  /** chapter sign at the top. Name the chapters with chapterList, or get plain default names. */ chapters?: boolean;
  /** [first line of the chapter, name], e.g. [[0, "The mystery"], [3, "How it works"]] */ chapterList?: [number, string][];
};
