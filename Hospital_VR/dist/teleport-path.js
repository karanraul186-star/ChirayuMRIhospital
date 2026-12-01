import * as THREE from 'three';
import {canStand} from './navigation.js?v=rectangular-panels-r12';
// Reused vectors and result array: call sites consume results before the next query.
export function createTeleportPath(getBoxes){
 const pool=Array.from({length:61},()=>new THREE.Vector3()),points=[],origin=new THREE.Vector3(),velocity=new THREE.Vector3(),raw=new THREE.Vector3(),direction=new THREE.Vector3(),hit=new THREE.Vector3(),ray=new THREE.Ray();
 const result={points,target:null,valid:false};
 return function teleportPath(controller){
  controller.updateWorldMatrix(true,false);origin.setFromMatrixPosition(controller.matrixWorld);velocity.set(0,0,-1).transformDirection(controller.matrixWorld).multiplyScalar(5);
  points.length=0;points.push(pool[0].copy(origin));result.target=null;result.valid=false;const boxes=getBoxes();
  for(let i=1;i<=60;i++){
   const t=i*.035,p=pool[i].copy(origin).addScaledVector(velocity,t);p.y-=4.9*t*t;const prev=points[points.length-1];
   const landed=p.y<=.025;
   if(landed){raw.copy(p);const blend=(prev.y-.025)/(prev.y-p.y);p.copy(prev).lerp(raw,blend);p.y=.025;}
   direction.copy(p).sub(prev);const length=direction.length();ray.set(prev,direction.normalize());let blocked=false;
   for(const box of boxes){if(ray.intersectBox(box,hit)&&hit.distanceTo(prev)<=length){p.copy(hit);blocked=true;break;}}
   points.push(p);if(blocked)break;if(landed){result.target=p;result.valid=canStand(p.x,p.z,boxes)&&p.distanceTo(origin)<8;break;}
  }return result;
 };
}
