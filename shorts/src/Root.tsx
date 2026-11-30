import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { FlagpoleShort, FLAGPOLE_FRAMES } from "./videos/flagpole/Flagpole";

export const Root: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FlagpoleShort" component={FlagpoleShort} durationInFrames={FLAGPOLE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
