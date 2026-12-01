import * as THREE from 'three';

export function addPreparationPoster(scene){
 const existing=scene.getObjectByName('MRI_Preparation_Poster');if(existing)return existing;
 const height=2.3,width=height*916/947;
 const group=new THREE.Group();group.name='MRI_Preparation_Poster';
 // Corridor face of the wall between Control_Wall_A and Consult_Wall_B.
 // Door openings end at z=-2.20 and begin at z=1.92; keep clear of both.
 group.position.set(.97,1.65,-.14);group.rotation.y=-Math.PI/2;
 const frame=new THREE.Mesh(new THREE.BoxGeometry(width+.08,height+.08,.04),new THREE.MeshStandardMaterial({color:'#263746',roughness:.85,metalness:0}));
 frame.name='MRI_Preparation_Frame';group.add(frame);
 const texture=new THREE.TextureLoader().load('./assets/mri-patient-preparation.png');
 texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=2;
 const image=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
 image.name='MRI_Preparation_Image';image.position.z=.025;group.add(image);
 scene.add(group);return group;
}
