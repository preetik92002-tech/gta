// Three.js scene, camera, renderer, lights, and procedural sky.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

// ---------- scene ----------
export const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xbcd0e0,90,520);
export const cam=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,2500);
export const r=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(innerWidth,innerHeight);
r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.8;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;document.body.appendChild(r.domElement);
addEventListener('resize',()=>{r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()});
export const hemi=new THREE.HemisphereLight(0xcfe4ff,0x5a6a3a,.7);scene.add(hemi);
export const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:1,far:500});sun.shadow.bias=-.0004;sun.shadow.normalBias=.4;scene.add(sun,sun.target);
export const sky=new Sky();sky.scale.setScalar(1800);scene.add(sky);
Object.assign(sky.material.uniforms,{turbidity:{value:5},rayleigh:{value:1.6},mieCoefficient:{value:.005},mieDirectionalG:{value:.82}});
export const sunVec=new THREE.Vector3();
