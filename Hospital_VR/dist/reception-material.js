import * as THREE from 'three';

export const RECEPTION_PALETTE={skin:'#B97A57',hair:'#3B2F2A',eyes:'#493126',lips:'#A96F68',uniform:'#2563EB'};

// Selective material treatment of the original atlas, not a replacement face or UV layout.
// Coordinates below use the GLTF texture's top-origin UV convention (flipY=false).
export function styleReceptionMaterial(original){
 const m=original.clone();
 m.color.set(0xffffff);m.emissiveIntensity=0;m.metalness=0;m.metalnessMap=null;
 m.roughness=.86;m.roughnessMap=null;m.envMapIntensity=.22;m.normalScale?.set(.38,.38);
 m.onBeforeCompile=shader=>{
  for(const [key,hex] of Object.entries(RECEPTION_PALETTE))shader.uniforms['reception_'+key]={value:new THREE.Color(hex)};
  shader.fragmentShader=`uniform vec3 reception_skin,reception_hair,reception_eyes,reception_lips,reception_uniform;
float receptionOval(vec2 uv,vec2 centre,vec2 radius){return 1.0-smoothstep(.65,1.0,length((uv-centre)/radius));}
`+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float skinWeight=0.0,clothWeight=0.0,hairWeight=0.0,eyeWeight=0.0,lipWeight=0.0,microDetail=0.0;
#ifdef USE_MAP
 vec3 originalColour=diffuseColor.rgb;
 vec3 sampleSRGB=pow(max(originalColour,vec3(0.0)),vec3(1.0/2.2));
 float peak=max(sampleSRGB.r,max(sampleSRGB.g,sampleSRGB.b));
 skinWeight=smoothstep(.035,.12,sampleSRGB.r-sampleSRGB.g)*smoothstep(-.025,.055,sampleSRGB.g-sampleSRGB.b)*smoothstep(.28,.55,sampleSRGB.r);
 clothWeight=smoothstep(.06,.2,sampleSRGB.b-sampleSRGB.r)*smoothstep(.02,.12,sampleSRGB.g-sampleSRGB.r);
 hairWeight=1.0-smoothstep(.12,.27,peak);
 // Eye islands: preserve white sclera and dark pupils; tint only brown iris texels.
 float eyeArea=max(receptionOval(vMapUv,vec2(.749,.157),vec2(.012,.013)),max(receptionOval(vMapUv,vec2(.944,.144),vec2(.009,.016)),receptionOval(vMapUv,vec2(.196,.920),vec2(.009,.015))));
 eyeWeight=eyeArea*(1.0-smoothstep(.48,.7,peak))*smoothstep(.07,.18,peak);
 lipWeight=receptionOval(vMapUv,vec2(.382,.140),vec2(.012,.030))*smoothstep(.13,.24,sampleSRGB.r-sampleSRGB.g);
 // Per-channel ratios retain baked cheek shading, pores, strands, seams and folds.
 vec3 skinTint=reception_skin*clamp(originalColour/vec3(.888,.584,.397),vec3(.3),vec3(1.5));
 vec3 clothTint=reception_uniform*clamp(originalColour.b/.53,.3,1.45);
 vec3 hairTint=reception_hair*clamp(dot(originalColour,vec3(.2126,.7152,.0722))/.007,.35,1.65);
 diffuseColor.rgb=mix(originalColour,skinTint,skinWeight);
 diffuseColor.rgb=mix(diffuseColor.rgb,clothTint,clothWeight);
 diffuseColor.rgb=mix(diffuseColor.rgb,hairTint,hairWeight*(1.0-eyeArea));
 diffuseColor.rgb=mix(diffuseColor.rgb,reception_eyes*clamp(peak/.3,.45,1.5),eyeWeight);
 diffuseColor.rgb=mix(diffuseColor.rgb,reception_lips*clamp(sampleSRGB.r/.65,.5,1.3),lipWeight);
 // Very faint, distance-filtered surface variation: no animated noise or extra textures.
 vec2 fineUV=vMapUv*1500.0;
 float filterWeight=1.0-smoothstep(.35,1.2,max(fwidth(fineUV.x),fwidth(fineUV.y)));
 microDetail=(sin(fineUV.x*6.283)*sin(fineUV.y*6.283))*.015*filterWeight;
#endif
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.67+microDetail,skinWeight);
roughnessFactor=mix(roughnessFactor,.88+microDetail,clothWeight);
roughnessFactor=mix(roughnessFactor,.72,hairWeight);
roughnessFactor=mix(roughnessFactor,.64,lipWeight);
roughnessFactor=mix(roughnessFactor,.3,eyeWeight);
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
// Gentle skin colour bleed from existing illumination; lightweight scattering approximation.
reflectedLight.indirectDiffuse+=reflectedLight.directDiffuse*reception_skin*.07*skinWeight*(1.0-lipWeight);
`);
 };
 m.customProgramCacheKey=()=> 'reception-skin-shading-palette-v3';
 m.needsUpdate=true;m.depthTest=true;m.depthWrite=true;
 return m;
}
