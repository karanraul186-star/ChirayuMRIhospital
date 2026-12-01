import * as THREE from 'three';
export const MRI_ANIMATION_SECONDS=25;
const ease=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);};
// The supplied exploded asset stores cover separation in node translations,
// but stores the educational coils/rails in vertex coordinates. Undo only
// those documented offsets; never edit geometry, material, scale or hierarchy.
export function createMRIDisassembly(model,scanner){
 const records=[];model.updateMatrixWorld(true);scanner.updateWorldMatrix(true,true);
 const covers=new THREE.Box3();model.traverse(o=>{if(o.isMesh&&/^(Housing_|Front_|Original_Bore|Top_Display)/.test(o.name)){o.geometry.computeBoundingBox();covers.union(o.geometry.boundingBox);}});
 const actual=scanner.userData.mriOriginalBounds?.clone()||new THREE.Box3().setFromObject(scanner),size=covers.getSize(new THREE.Vector3()),actualSize=actual.getSize(new THREE.Vector3());
 const scale=actualSize.y/size.y;
 model.scale.setScalar(scale);model.position.copy(actual.getCenter(new THREE.Vector3())).addScaledVector(covers.getCenter(new THREE.Vector3()),-scale);
 const origin=model.position.clone();
 model.traverse(o=>{if(!o.isMesh)return;const end=o.position.clone(),start=new THREE.Vector3();let a=3,b=7;
  if(/^(Main_|Magnet_|Flange_Bolt)/.test(o.name)){start.set(1.35,0,0);a=7;b=12;}
  else if(/^(Gradient_|RF_|Bore_End)/.test(o.name)){start.set(-.1,0,0);a=/Gradient/.test(o.name)?7:12;b=/Gradient/.test(o.name)?12:16;}
  else if(/Original_Bore|Front_Champagne/.test(o.name)){a=12;b=16;}
  else if(/^(Table_|cup_low|Cup_med|Cuptable)/.test(o.name)){a=16;b=20;if(o.name.startsWith('Table_Upper_Rail'))start.set(-2.1,-.48,-1.5);}
  else if(/Control|button|switch|Top_Display/.test(o.name)){a=3;b=7;}
  // Keep the existing exploded ordering, compressed only in separation distance
  // to fit the room at the original scanner's physical scale.
  const target=end.clone();target.x=start.x+(target.x-start.x)*.72;
  if(/^(Main_|Magnet_|Flange_Bolt)/.test(o.name))target.x=-.25;
  else if(/Housing_Left/.test(o.name))target.x=-2.8;
  records.push({object:o,start,end:target,quaternion:o.quaternion.clone(),scale:o.scale.clone(),a,b});
 });
 let time=0,direction=0,paused=false;
 function apply(){for(const r of records){const f=.95*ease((time-r.a)/(r.b-r.a))+.05*ease((time-20)/3);r.object.position.lerpVectors(r.start,r.end,f);r.object.quaternion.copy(r.quaternion);r.object.scale.copy(r.scale);r.object.updateMatrix();}model.position.copy(origin);model.updateMatrixWorld(true);}
 apply();
 return {records,apply,open(){if(direction||time!==0)return false;direction=1;paused=false;return true;},reverse(){if(direction||time!==25)return false;direction=-1;paused=false;return true;},pause(){if(direction)paused=!paused;},reset(){time=0;direction=0;paused=false;apply();},update(dt){if(!direction||paused)return false;time=THREE.MathUtils.clamp(time+direction*Math.max(0,Number.isFinite(dt)?dt:0),0,25);if(time<1e-8)time=0;if(time>25-1e-8)time=25;apply();if(time===0||time===25)direction=0;return true;},get time(){return time;},get running(){return direction!==0;},get paused(){return paused;},get direction(){return direction;},get progress(){return Math.round(time/25*100);},get labelOpacity(){return ease((time-23)/2);},get phase(){return direction<0?'Reassembling':time<3?'Assembled scanner':time<7?'Opening housing':time<12?'Magnet and gradients':time<16?'RF coil and bore':time<20?'Patient table':time<23?'Final positioning':time<25?'Revealing labels':'Exploded view';}};
}
