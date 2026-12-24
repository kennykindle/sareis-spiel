// DJ hinter dem Pult: nickt, dreht an den Reglern, hebt ab und zu den Arm.
import { Pose } from './figuren.js';
import { djPose } from './posen.js';
import { DJ } from '../scenes/wege.js';
const P = new Pose();
export const zeichneDJ = (figuren, zeile, t, takt) => figuren.setze(zeile, DJ.x + 0.72, 0, DJ.z, -Math.PI / 2, 1.03, (djPose(P.leer(), t, takt), P));
