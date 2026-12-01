import * as THREE from 'three';
// Add four metres behind the scanner. Front entrances and equipment retain their transforms.
export function extendMRIRoom(hospital){
 if(hospital.userData.mriRoomExtended)return;
 hospital.userData.mriRoomExtended=true;
 hospital.updateMatrixWorld(true);
 const stretchNames=/^(EastWall|WestWall|Hospital_Floor|Hospital_Inside_Wooden_Ceiling\d*|Hospital_Roof_OuterWood\d*|Outer_BaseTrim\d*|TileLine_X_.*)$/;
 const p=new THREE.Vector3();
 hospital.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const translate=mesh.name==='NorthWall'||mesh.name==='North_BaseTrim';
  if(!translate&&!stretchNames.test(mesh.name))return;
  const bounds=new THREE.Box3().setFromObject(mesh),span=bounds.max.z-bounds.min.z;
  const inverse=mesh.matrixWorld.clone().invert();
  mesh.geometry=mesh.geometry.clone();const positions=mesh.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   p.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
   p.z-=translate?4:4*(bounds.max.z-p.z)/span;
   p.applyMatrix4(inverse);positions.setXYZ(i,p.x,p.y,p.z);
  }
  positions.needsUpdate=true;mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();
 });
 // Keep one-metre floor joints instead of enlarging the tiles.
 const line=hospital.getObjectByName('TileLine_Y_12');
 if(line)for(let i=13;i<=16;i++){const copy=line.clone();copy.name='TileLine_Y_'+i;copy.position.z-=i-12;line.parent.add(copy);}
 for(const n of ['CeilingPanel_18','CeilingPanel_19','CeilingPanel_20']){
  const panel=hospital.getObjectByName(n);if(!panel)continue;
  const copy=panel.clone();copy.name=n+'_MRI_Extension';copy.position.z-=3.4;panel.parent.add(copy);
 }
 hospital.updateMatrixWorld(true);
}
