import * as THREE from 'three';

export function addBrainWallChart(scene){
 const existing=scene.getObjectByName('Brain_Wall_Chart');if(existing)return existing;
 const width=3,height=width*1086/1448;
 const group=new THREE.Group();group.name='Brain_Wall_Chart';
 // Corridor-facing side of ScanBoundary_Left, clear of the MRI doorway and corner plant.
 group.position.set(-5.135,1.65,-4.47);
 const frame=new THREE.Mesh(new THREE.BoxGeometry(width+.08,height+.08,.04),new THREE.MeshStandardMaterial({color:'#263746',roughness:.85,metalness:0}));
 frame.name='Brain_Chart_Frame';group.add(frame);
 const texture=new THREE.TextureLoader().load('./assets/brain-wall-chart.png');
 texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
 const image=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
 image.name='Brain_Chart_Image';image.position.z=.025;group.add(image);
 scene.add(group);return group;
}
