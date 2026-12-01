import * as THREE from 'three';
export function makeObservationGlassFrameless(hospital){
 const removed=[];hospital.traverse(o=>{if(o.name.startsWith('GlassFrame'))removed.push(o);});removed.forEach(o=>o.removeFromParent());
 const glass=hospital.getObjectByName('Observation_Glass');if(!glass)return {removed:removed.map(o=>o.name)};
 // One inexpensive transparent pass per eye avoids transmission's extra scene
 // render and stereo refraction mismatch. Original geometry/collision retained.
 const material=new THREE.MeshStandardMaterial({name:'Frameless clear observation glass',color:0xffffff,metalness:0,roughness:.05,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:.12});material.forceSinglePass=true;
 glass.material=material;glass.castShadow=glass.receiveShadow=false;glass.renderOrder=2;glass.userData.frameless=false;
 if(!glass.getObjectByName('Observation_Perimeter_Border')){
  glass.geometry.computeBoundingBox();const b=glass.geometry.boundingBox,c=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3()),t=.035;
  const border=new THREE.Group();border.name='Observation_Perimeter_Border';glass.add(border);
  const black=new THREE.MeshStandardMaterial({color:'#18212B',roughness:.82,metalness:0});
  for(const [name,w,h,x,y]of [['Top',size.x,t,c.x,b.max.y],['Bottom',size.x,t,c.x,b.min.y],['Left',t,size.y+t,b.min.x,c.y],['Right',t,size.y+t,b.max.x,c.y]]){
   const rail=new THREE.Mesh(new THREE.BoxGeometry(w,h,.06),black);rail.name='Observation_Border_'+name;rail.position.set(x,y,c.z);border.add(rail);
  }
 }
 return {removed:removed.map(o=>o.name),glass:glass.name};
}
