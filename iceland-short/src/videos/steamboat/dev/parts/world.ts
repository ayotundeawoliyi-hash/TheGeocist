// World preview: the outdoor river world (world2.ts) round a white stand-in boat at the origin.
import * as THREE from "three";
import { preview } from "../partview";
import { banks } from "../../river";
import { box } from "../../../barings/real";
import { K } from "../../kitpaint";

preview({
  old: (ctx) => {
    ctx.R.add(banks());
    box(ctx.R, 7.6, 1.5, 24, K.white(), 0, 0, -4, 0.05);
  },
});
