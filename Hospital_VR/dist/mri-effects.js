import * as THREE from 'three';
export const MRI_OBJECTS=Object.freeze({table:'NewMRI_Table',patient:'MRI_Patient',scanner:'NewMRI_MRI'});
export function setupMRIEffects(hospital,scene){hospital.updateMatrixWorld(true);const objects=Object.fromEntries(Object.entries(MRI_OBJECTS).map(([k,n])=>[k,hospital.getObjectByName(n)]));for(const [k,o]of Object.entries(objects))if(!o?.isMesh)throw Error(`MRI ${k} missing: expected GLB mesh ${MRI_OBJECTS[k]}. Check MRI_OBJECTS in mri-effects.js.`);
 const {table,patient,scanner}=objects,home=table.position.clone();table.attach(patient);hospital.updateMatrixWorld(true);const pb=new THREE.Box3().setFromObject(patient),sb=new THREE.Box3().setFromObject(scanner);const center=pb.getCenter(new THREE.Vector3());
 // Inspected supplied chirayu.glb: supine head at the negative-Z end, toward the bore.
 const headWorld=new THREE.Vector3(center.x,pb.max.y-.13,pb.min.z+.16),headLocal=table.worldToLocal(headWorld.clone());const targetHead=headWorld.clone();targetHead.z=(sb.min.z+sb.max.z)/2;const deltaWorld=targetHead.clone().sub(headWorld),parent=table.parent;parent.updateWorldMatrix(true,false);const delta=parent.worldToLocal(targetHead.clone()).sub(parent.worldToLocal(headWorld.clone()));
 const anchor=new THREE.Group();anchor.position.copy(headWorld);scene.add(anchor);const effect=new THREE.Group();anchor.add(effect);effect.visible=false;
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.225,.013,8,48),new THREE.MeshBasicMaterial({color:0x00bfff,transparent:true,opacity:.85,depthWrite:false}));effect.add(ring);
 const sheet=new THREE.Mesh(new THREE.CircleGeometry(.215,48),new THREE.MeshBasicMaterial({color:0x007bff,transparent:true,opacity:.09,side:THREE.DoubleSide,depthWrite:false}));effect.add(sheet);const glow=new THREE.PointLight(0x00bfff,0,1.25,2);anchor.add(glow);
 const headphones=new THREE.Group();headphones.name='Patient_MRI_HearingProtection';anchor.add(headphones);
 const shell=new THREE.MeshStandardMaterial({color:0x263e50,roughness:.65,metalness:0}),pad=new THREE.MeshStandardMaterial({color:0x111820,roughness:.95});
 for(const side of [-1,1]){const cup=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),shell);cup.name='Headphone_Earcup_'+side;cup.scale.set(.035,.079,.065);cup.position.set(side*.145,0,0);headphones.add(cup);const cushion=new THREE.Mesh(new THREE.TorusGeometry(.051,.014,8,24),pad);cushion.rotation.y=Math.PI/2;cushion.scale.y=1.25;cushion.position.set(side*.123,0,0);headphones.add(cushion);}
 const band=new THREE.Mesh(new THREE.TorusGeometry(.145,.017,8,32,Math.PI),shell);band.name='Headphone_Headband';band.rotation.x=-Math.PI/2;headphones.add(band);
 const headPosition=new THREE.Vector3();let lastOffset=NaN;

 return {table,patient,scanner,home,headWorld,targetHead,travel:deltaWorld.length(),effect,glow,headphones,anchor,update(engine,time,hearing){if(engine.offset!==lastOffset){lastOffset=engine.offset;table.position.copy(home).addScaledVector(delta,engine.offset);table.updateWorldMatrix(true,false);anchor.position.copy(headPosition.copy(headLocal).applyMatrix4(table.matrixWorld));}effect.visible=engine.effectOn;glow.intensity=engine.effectOn?2.2:0;headphones.visible=true;if(!engine.effectOn)return;const sweep=.13*Math.sin(time*2.1);ring.position.z=sweep;sheet.position.z=sweep;ring.material.opacity=.76+.08*Math.sin(time*1.4);},shutdown(){effect.visible=false;glow.intensity=0;}};
}
