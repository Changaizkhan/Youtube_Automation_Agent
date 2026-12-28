// A second Remotion entry, only for looking at the examples: node scripts/sheet.mjs example-1
import React from "react";
import { Composition, registerRoot } from "remotion";
import { Episode } from "../Episode";
import type { Timing } from "../kit";
import type { EpisodeDef } from "../types";
import one from "./example-1";
import two from "./example-2";
const ALL: EpisodeDef[] = [one, two];
const Show: React.FC<{ id: string; timing: Timing }> = ({ id }) => React.createElement(Episode, { def: ALL.find((e) => e.id === id)!, audio: false });
registerRoot(() => React.createElement(React.Fragment, null, ALL.map((d) => React.createElement(Composition<any, any>, { key: d.id, id: d.id, component: Show, defaultProps: { id: d.id, timing: d.timing }, width: 1080, height: 1920, fps: 60, durationInFrames: Math.round(d.timing.duration * 60) }))));
