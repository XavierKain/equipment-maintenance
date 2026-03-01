import { Composition } from "remotion";
import { MaintenanceVideo } from "./MaintenanceVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MaintenanceVideo"
      component={MaintenanceVideo}
      durationInFrames={900}
      fps={30}
      width={900}
      height={1600}
    />
  );
};
