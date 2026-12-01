import * as THREE from 'three';
export function renameHospitalSign(hospital,scene){
 const original=hospital.getObjectByName('HospitalTitle');
 if(!original||scene.getObjectByName('ChirayuHospitalTitle'))return;
 hospital.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(original),center=bounds.getCenter(new THREE.Vector3());
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#263746';ctx.textAlign='center';ctx.textBaseline='middle';
 let size=200;ctx.font='600 '+size+'px Arial, sans-serif';
 while(ctx.measureText('CHIRAYU HOSPITAL').width>1980){size--;ctx.font='600 '+size+'px Arial, sans-serif';}
 ctx.fillText('CHIRAYU HOSPITAL',1024,128);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.6,.45),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
 sign.name='ChirayuHospitalTitle';sign.position.set(center.x,center.y,bounds.max.z+.004);
 scene.add(sign);original.visible=false;
 return sign;
}
