import {clouds,frame,orbit,scene} from '../engine/index.mjs';

export const experiences={
  passage:{name:'태양의 문',cloud:'cumulus',lighting:'gold',wind:1.6,lift:.6,lead:7.4},
  thermal:{name:'상승 기류',cloud:'cumulonimbus',lighting:'dawn',wind:18,lift:1.85,shear:1.6,swirl:.75,pan:.31},
  vortex:{name:'메조사이클론',cloud:'supercell',lighting:'storm',bearing:-55,elevation:15,exposure:.52,wind:10,lift:.42,swirl:1.85,shear:.7,pan:-.45},
  tide:{name:'태양 조류',cloud:'sea',lighting:'ember',wind:4.6,lift:1.36,shear:1.78,swirl:.19,lead:1.8,pace:2.85,phase:2},
  wave:{name:'정상파',cloud:'lenticular',lighting:'moon',wind:8,lift:1.7,swirl:.7,shear:.6,lead:2},
  vault:{name:'대성당',cloud:'mammatus',lighting:'gold',wind:2.5,lift:.85,swirl:1.3,shear:.5,lead:3.7}
};
export function recipe(id){
  const {name,pan,lead,phase,...state}=experiences[id];
  return scene({pace:1,...state});
}
export function panView(id,time,aspect){
  const {cloud,pan}=experiences[id];
  const home=frame(cloud,aspect),family=clouds[cloud];
  const phase=time*Math.PI/27;
  const dist=Math.hypot(...home.position.map((x,i)=>x-family.focus[i]));
  return orbit(family.focus,dist*(.97+.048*Math.cos(phase)),pan*Math.sin(phase),
    home.pitch+.063*Math.sin(phase),home.fov);
}
export const passes=[
  [5,'타원체','시드 형태','dᵢ = rₘᵢₙ (1 − ‖(p − cᵢ) / rᵢ‖)','assembly','엽 반경  /  km'],
  [1,'거리','부드러운 결합','max(a,b) + h² / (4k)','slice','장  /  X 단면'],
  [6,'복셀','밀도 샘플','ρ = smoothstep(−.018, .181, d)','slice','밀도  /  X 단면'],
  [2,'침식','볼륨 단면','d′ = d + ε · Δd','slice','밀도  /  X 단면'],
  [3,'그림자','태양 투과율','T = exp(−∫ σₜ ρ ds)','bearing','투과율  /  태양 광선'],
  [4,'산란','산란 차수','Σ wᵢ exp(−kᵢ τ)','reveal','투과율  /  태양 광선'],
  [0,'최종 합성','복사 휘도','L = Σ Tᵢ αᵢ Lᵢ + Tₙ Lsky','scattering','투과율  /  태양 광선']
];
