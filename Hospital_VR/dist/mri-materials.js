import * as THREE from 'three';
export const MRI_PALETTE=Object.freeze({body:'#F2F0E8',front:'#BDA38D',tunnel:'#35383B',controls:'#41464B',table:'#C6AD91',trim:'#175B63',base:'#C5CACD',screen:'#080A0C',accent:'#A85E5A'});
// Preserve the existing atlas, UVs and geometry. Its colour regions identify the casing parts.
export function styleMRIMaterials(hospital){
 const scanner=hospital.getObjectByName('NewMRI_MRI');if(!scanner)return;
 const m=scanner.material.clone();scanner.material=m;m.color.set('#FFFFFF');m.roughness=.55;m.metalness=0;m.envMapIntensity=.35;
 const prior=m.onBeforeCompile;
 m.onBeforeCompile=shader=>{
  prior.call(m,shader);
  shader.uniforms.mriPlacementOffset={value:hospital.userData.mriPlacementOffset||new THREE.Vector3()};
  for(const [key,value] of Object.entries(MRI_PALETTE))shader.uniforms['mri_'+key]={value:new THREE.Color(value)};
  shader.vertexShader='uniform vec3 mriPlacementOffset;\nvarying vec3 mriWorldPosition;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmriWorldPosition=(modelMatrix*vec4(position,1.0)).xyz-mriPlacementOffset;');
  shader.fragmentShader='varying vec3 mriWorldPosition;\nuniform vec3 mri_body,mri_front,mri_tunnel,mri_controls,mri_table,mri_trim,mri_base,mri_screen,mri_accent;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  vec3 atlas=diffuseColor.rgb;
  bool panel=abs(mriWorldPosition.x)>.59 && mriWorldPosition.y>1.24 && mriWorldPosition.y<1.41 && mriWorldPosition.z>-9.21;
  if(atlas.r<.015 && atlas.g<.015 && atlas.b<.015){diffuseColor.rgb=mri_screen;}
  else if(panel){
   // Keep light button legends and the original dark display details.
   if(atlas.r>.04 && atlas.r<.45)diffuseColor.rgb=mri_controls;
  }else if(atlas.g>atlas.r*1.5 && atlas.b>atlas.r*1.5){diffuseColor.rgb=mri_trim;}
  else if(atlas.r>atlas.b*1.25 && atlas.r>.5){diffuseColor.rgb=mri_front;}
  else if(atlas.r>.45){diffuseColor.rgb=mri_body;}
  else if(atlas.r>.04){diffuseColor.rgb=mri_tunnel;}
  `);
 };
 m.customProgramCacheKey=()=> 'mri-champagne-palette-20261019';m.needsUpdate=true;
 for(const name of ['NewMRI_Table','NewMRI_Cuptable','NewMRI_Cup_med','NewMRI_cup_low']){
  const mesh=hospital.getObjectByName(name);if(!mesh?.isMesh)continue;
  mesh.material=mesh.material.clone();mesh.material.color.set(name==='NewMRI_cup_low'?MRI_PALETTE.trim:MRI_PALETTE.base);
  mesh.material.roughness=.65;mesh.material.metalness=0;mesh.material.envMapIntensity=.3;
  if(name==='NewMRI_Table'){
   const material=mesh.material;
   material.color.set('#FFFFFF');
   material.onBeforeCompile=shader=>{
    shader.uniforms.mriPlacementOffset={value:hospital.userData.mriPlacementOffset||new THREE.Vector3()};
    Object.assign(shader.uniforms,{mriCushion:{value:new THREE.Color(MRI_PALETTE.table)},mriTrim:{value:new THREE.Color(MRI_PALETTE.trim)},mriBase:{value:new THREE.Color(MRI_PALETTE.base)}});
    shader.vertexShader='uniform vec3 mriPlacementOffset;\nvarying vec3 mriTablePosition;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmriTablePosition=(modelMatrix*vec4(position,1.0)).xyz-mriPlacementOffset;');
    shader.fragmentShader='varying vec3 mriTablePosition;\nuniform vec3 mriCushion,mriTrim,mriBase;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     // Verified table bounds: top 0.967 m, bottom 0.671 m; follows the moving table.
     float upper=smoothstep(.87,.90,mriTablePosition.y);
     float side=smoothstep(.275,.30,abs(mriTablePosition.x-.0027));
     diffuseColor.rgb=mix(mriBase,mix(mriCushion,mriTrim,side),upper);
    `);
   };
   material.customProgramCacheKey=()=> 'mri-sand-cushion-teal-trim-v1';material.needsUpdate=true;
  }
 }
 const emergency=hospital.getObjectByName('NewMRI_button3');
 if(emergency?.isMesh){emergency.material=emergency.material.clone();emergency.material.color.set(MRI_PALETTE.accent);emergency.material.roughness=.65;emergency.material.metalness=0;}
}
