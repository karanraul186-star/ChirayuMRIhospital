import * as THREE from 'three';

// Apply only to verified reception assets; never mutate shared hospital materials.
export function styleReceptionDecor(hospital){
 const matte=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:.2});
 const title=matte('#263746'),tagline=matte('#007F86'),wall=matte('#E0E0E0');
 const teal=matte('#527D82'),sage=matte('#91A69B'),legs=matte('#343B40',.55,.25);
 function surfaceDetail(material,kind){
  material.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 decorPosition;\n'+s.vertexShader;
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndecorPosition=(modelMatrix*vec4(position,1.0)).xyz;');
   s.fragmentShader='varying vec3 decorPosition;\n'+s.fragmentShader;
   if(kind==='wood')s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float grainPhase=decorPosition.y*170.0+sin((decorPosition.x+decorPosition.z)*2.7)*2.0;
float grainFilter=1.0-smoothstep(.5,3.0,fwidth(grainPhase));
float grain=sin(grainPhase)*sin(grainPhase*.37)*.045*grainFilter;
diffuseColor.rgb*=1.0+grain;
`);
   if(kind==='fabric')s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
vec3 weave=decorPosition*900.0;
float weaveFilter=1.0-smoothstep(.5,2.0,length(fwidth(weave)));
roughnessFactor+=.018*sin(weave.x+weave.z)*sin(weave.y+weave.z)*weaveFilter;
`);
   if(kind==='counter'){
    s.uniforms.decorBase={value:new THREE.Color('#343B40')};s.uniforms.decorLED={value:new THREE.Color('#F5E6D3')};
    s.fragmentShader='uniform vec3 decorBase,decorLED;\n'+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float baseMask=1.0-smoothstep(.245,.255,decorPosition.y);
float ledMask=smoothstep(.302,.305,decorPosition.y)*(1.0-smoothstep(.322,.325,decorPosition.y));
diffuseColor.rgb=mix(diffuseColor.rgb,decorBase,baseMask);
diffuseColor.rgb=mix(diffuseColor.rgb,decorLED,ledMask);
`);
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.85,baseMask);');
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=decorLED*ledMask*.3;');
   }
  };
  material.customProgramCacheKey=()=> 'reception-decor-'+kind+'-v1';
 }
 surfaceDetail(teal,'fabric');surfaceDetail(sage,'fabric');
 const wood=matte('#B58B68',.65),counter=matte('#F2F3F1',.4);surfaceDetail(wood,'wood');surfaceDetail(counter,'counter');
 const changed=[];
 hospital.traverse(o=>{
  if(!o.isMesh)return;let material=null;
  if(o.name==='HospitalTitle')material=title;
  else if(o.name==='HospitalTagline')material=tagline;
  else if(o.name==='ReceptionFeatureWall')material=wall;
  else if(/^Reception_Rose_Wood_/.test(o.name))material=wood;
  else if(/^Reception_White_/.test(o.name))material=counter;
  else if(/^Wait_[LR]_\d+_/.test(o.name))material=/_Leg/.test(o.name)?legs:o.material.name.includes('Blue')?teal:sage;
  if(material){o.material=material;changed.push(o.name);}
 });
 return changed;
}
