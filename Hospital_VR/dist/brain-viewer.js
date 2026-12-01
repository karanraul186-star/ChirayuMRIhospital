import * as THREE from 'three';

// Lightweight illustrative anatomy, not a reconstruction of the patient's MRI.
export function createBrainViewer(renderer){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#061724');
 const camera=new THREE.PerspectiveCamera(35,610/440,.1,20);camera.position.set(0,.12,3.8);
 scene.add(new THREE.HemisphereLight(0xc9f6ff,0x18324a,2.2));const light=new THREE.DirectionalLight(0xb7efff,2.5);light.position.set(2,3,4);scene.add(light);
 const brain=new THREE.Group();brain.rotation.set(.12,-.45,0);scene.add(brain);const parts=[];
 function part(name,scale,pos,color,folds=false){const g=new THREE.SphereGeometry(1,48,32),p=g.attributes.position;
  if(folds){for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const ridge=1+.035*Math.sin(24*y+4*Math.sin(7*z))*Math.cos(17*z+3*Math.sin(8*x));p.setXYZ(i,x*ridge,y*ridge,z*ridge);}g.computeVertexNormals();}
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.55,metalness:.05,emissive:0x003c66,emissiveIntensity:0}));m.name=name;m.scale.set(...scale);m.position.set(...pos);brain.add(m);parts.push(m);return m;}
 part('Left hemisphere',[.32,.64,.78],[-.335,.1,0],0x8ed7e9,true);part('Right hemisphere',[.32,.64,.78],[.335,.1,0],0x86c6da,true);
 part('Cerebellum',[.42,.26,.33],[0,-.47,-.39],0x6daebe,true);part('Brainstem',[.11,.34,.12],[0,-.66,-.12],0xa2d0d9);
 const plane=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.8),new THREE.MeshBasicMaterial({color:0x00bfff,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));plane.rotation.y=Math.PI/2;brain.add(plane);plane.visible=false;
 const target=new THREE.WebGLRenderTarget(512,368,{depthBuffer:true});target.texture.name='MRI brain viewport';
 let selected=-1,zoom=1,dirty=true,acc=0;const viewport=new THREE.Vector4(),scissor=new THREE.Vector4();
 function rotate(dx,dy){brain.rotation.y+=dx;brain.rotation.x=THREE.MathUtils.clamp(brain.rotation.x+dy,-1.1,1.1);dirty=true;}
 function setZoom(delta){zoom=THREE.MathUtils.clamp(zoom+delta,.65,1.65);camera.position.z=3.8/zoom;dirty=true;}
 function highlight(i){selected=i;dirty=true;}
 function reset(){brain.rotation.set(.12,-.45,0);zoom=1;camera.position.z=3.8;selected=-1;dirty=true;}
 function update(dt,engine,visible,dragging=false){if(!visible)return;acc+=dt;const paused=['Stopped','Emergency'].includes(engine.state)||(engine.state==='Withdrawing'&&engine.returnEnd!=='Complete');
  if(!paused&&!dragging){brain.rotation.y+=Math.min(dt,.1)*.16;dirty=true;}
  plane.visible=engine.effectOn;plane.position.x=-.65+1.3*(engine.percentage/100);
  parts.forEach((p,i)=>{const intensity=i===selected?.65:engine.effectOn?.25:0;if(p.material.emissiveIntensity!==intensity){p.material.emissiveIntensity=intensity;dirty=true;}p.material.emissive.set(i===selected?0x00e5c0:0x008cff);});
  if(engine.effectOn)dirty=true;if(!dirty||acc<1/15||!renderer?.setRenderTarget)return;acc=0;dirty=false;
  const previous=renderer.getRenderTarget(),xr=renderer.xr.enabled,auto=renderer.autoClear,test=renderer.getScissorTest();renderer.getViewport(viewport);renderer.getScissor(scissor);
  try{renderer.xr.enabled=false;renderer.autoClear=true;renderer.setRenderTarget(target);renderer.setViewport(0,0,512,368);renderer.setScissorTest(false);renderer.render(scene,camera);}
  finally{renderer.setRenderTarget(previous);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(test);renderer.autoClear=auto;renderer.xr.enabled=xr;}
 }
 return {texture:target.texture,scene,brain,parts,plane,rotate,zoom:setZoom,highlight,reset,update,get selection(){return selected;},get scale(){return zoom;}};
}

// Deliberately labelled synthetic teaching slices for planes absent from the image assets.
export function drawTeachingSlice(canvas,axis,index){
 const c=canvas.getContext('2d'),n=128;canvas.width=canvas.height=n;const image=c.createImageData(n,n);const depth=(index-10)/12;
 for(let row=0;row<n;row++)for(let col=0;col<n;col++){let a=(col/n-.5)*2.5,b=(.5-row/n)*2.5;let x,y,z;if(axis==='Sagittal'){x=depth;y=b;z=a;}else if(axis==='Coronal'){x=a;y=b;z=depth;}else{x=a;y=depth;z=b;}
  const left=((x+.24)/.48)**2+((y-.08)/.72)**2+(z/.88)**2,right=((x-.24)/.48)**2+((y-.08)/.72)**2+(z/.88)**2,r=Math.min(left,right);let value=0;
  if(r<1){value=70+60*(1-r)+30*Math.sin(24*y+4*Math.sin(7*z))*Math.cos(17*z+3*Math.sin(8*x));if(r>.8)value=145+20*Math.sin(36*y+20*z);if(Math.abs(x)<.025)value=20;const vent=(x/.16)**2+((y-.08)/.2)**2+(z/.4)**2;if(vent<1)value=15;}
  const cerebellum=(x/.43)**2+((y+.5)/.28)**2+((z+.4)/.34)**2;if(cerebellum<1)value=100+25*Math.sin(y*80);const off=(row*n+col)*4;image.data[off]=image.data[off+1]=image.data[off+2]=Math.max(0,value);image.data[off+3]=255;
 }c.putImageData(image,0,0);return canvas;
}
