// World profiles apply on construction. During play, pixel ratio and shadow
// enablement are live, but changing terrain density would invalidate physics.
export const profiles={
  low:   {grid:24,trees:2700, grove:100,rock:650, grass:3500, near:800, terrain:1500,objects:650, treeLOD:95, tex:.5},
  medium:{grid:36,trees:5800, grove:160,rock:1200,grass:9500, near:2000,terrain:2200,objects:1000,treeLOD:165,tex:1},
  high:  {grid:48,trees:9700, grove:245,rock:2200,grass:20000,near:2800,terrain:2600,objects:1500,treeLOD:330,tex:1},
  ultra: {grid:48,trees:12200,grove:310,rock:2750,grass:24500,near:3600,terrain:3100,objects:1850,treeLOD:430,tex:1}
};
