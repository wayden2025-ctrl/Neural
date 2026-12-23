import { DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, type MeshPhysicalMaterialParameters, type MeshStandardMaterialParameters } from 'three'

/** Noise shared by every surface. Grain, brushing and wear are worked out per pixel, so nothing is a flat color and there are no image files to load. */
const NOISE = `varying vec3 vO;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03)*.26+vn(p*4.1)*.14+vn(p*8.3)*.1;}
`
interface Dress { /** Changes diffuseColor. */ color?: string; /** Changes roughnessFactor. */ rough?: string; /** Changes normal, in view space. */ normal?: string }
export function dress<M extends MeshStandardMaterial>(m: M, d: Dress, key: string): M {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{${d.color ?? ''}}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{${d.rough ?? ''}}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{${d.normal ?? ''}}`)
  }
  m.customProgramCacheKey = () => key; return m
}
const std = (o: MeshStandardMaterialParameters) => new MeshStandardMaterial(o), phy = (o: MeshPhysicalMaterialParameters) => new MeshPhysicalMaterial(o)

/** Oiled wood. The grain runs along x, y or z of the part. */
export const wood = (tone: 'walnut' | 'oak' | 'ebony' = 'walnut', along: 'x' | 'y' | 'z' = 'x') => {
  const [a, b] = { walnut: ['.030,.012,.006', '.150,.066,.028'], oak: ['.20,.105,.045', '.46,.27,.13'], ebony: ['.008,.006,.007', '.030,.022,.022'] }[tone], q = { x: 'vO.xyz', y: 'vO.yzx', z: 'vO.zxy' }[along]
  return dress(phy({ color: '#ffffff', roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.28 }), {
    color: `vec3 q=${q}; float w=fbm(vec3(q.x*.7,q.yz*2.2)); float ring=.5+.5*sin((length(q.yz*vec2(2.2,3.4)+vec2(.8,1.7))+w*1.1+q.x*.05)*21.); float pore=smoothstep(.62,.9,vn(vec3(q.x*5.,q.yz*70.))); diffuseColor.rgb=mix(vec3(${a}),vec3(${b}),ring*.62+w*.5)*(1.-pore*.45);`,
    rough: `vec3 q=${q}; roughnessFactor*=.8+.5*vn(vec3(q.x*3.,q.yz*60.));`,
  }, `wood${tone}${along}`)
}
type Finish = 'brushed' | 'turned' | 'sunray' | 'spotted' | 'striped' | 'plain'
const FINISH: Record<Finish, Dress> = {
  brushed: { rough: 'float n=vn(vec3(vO.x*2.,vO.y*2.,vO.z*2.)+vec3(0.,vn(vec3(vO.x*1.2,vO.yz*260.))*3.,0.)); roughnessFactor*=.8+.45*n;', normal: 'float n=vn(vec3(vO.x*1.2,vO.yz*260.))-.5; normal=normalize(normal+vec3(0.,n*.045,0.));' },
  // Cut on a lathe: hair-fine rings around the upright axis of the part.
  turned: { rough: 'float n=vn(vec3(vO.y*150.,length(vO.xz)*150.,1.)); roughnessFactor*=.75+.55*n;', normal: 'float n=vn(vec3(vO.y*210.,length(vO.xz)*210.,1.))-.5; normal=normalize(normal+vec3(0.,n*.05,0.));' },
  // Rings of light on a flat round face, like the dial side of a watch wheel.
  sunray: { rough: 'float a=atan(vO.y,vO.x); roughnessFactor*=.7+.7*vn(vec3(a*190.,length(vO.xy)*1.5,1.));', normal: 'float a=atan(vO.y,vO.x); float n=vn(vec3(a*190.,length(vO.xy)*1.5,1.))-.5; normal=normalize(normal+vec3(-sin(a),cos(a),0.)*n*.06);' },
  // The overlapping polished circles found inside fine watches.
  spotted: { rough: 'roughnessFactor*=.8+.5*vn(vO*40.);', normal: 'vec2 best=vec2(0.);float top=-1.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=floor(vO.xy*3.4)+vec2(i,j);vec2 c=(g+vec2(.5+.5*mod(g.y,2.),.5))/3.4;vec2 v=vO.xy-c;float o=g.x*.37+g.y*1.7;if(length(v)<.228&&o>top){top=o;best=v;}} float a=atan(best.y,best.x);float r=length(best); normal=normalize(normal+vec3(cos(a*2.),sin(a*2.),0.)*.055+vec3(best/max(r,.001)*sin(r*420.)*.02,0.));' },
  // Wide polished bands across a watch bridge.
  striped: { rough: 'roughnessFactor*=.75+.6*vn(vec3(vO.x*70.,vO.y*2.,1.));', normal: 'float u=fract((vO.x*.8+vO.y*.35)*4.2); normal=normalize(normal+vec3((u-.5)*.2,(u-.5)*.07,0.)+vec3((vn(vec3((vO.x*.8+vO.y*.35)*160.,0.,0.))-.5)*.05));' },
  plain: { rough: 'roughnessFactor*=.8+.5*fbm(vO*9.);' },
}
export const metal = (color: string, finish: Finish = 'plain', rough = 0.26) => dress(std({ color, metalness: 1, roughness: rough }), FINISH[finish], 'metal' + finish)
export const brass = (f: Finish = 'plain', r?: number) => metal('#E2A94F', f, r), steel = (f: Finish = 'plain', r?: number) => metal('#C9CED8', f, r), copper = (f: Finish = 'plain', r?: number) => metal('#D9764A', f, r), blued = () => metal('#2A4FD0', 'plain', 0.2), dark = (f: Finish = 'plain', r?: number) => metal('#4A4F5E', f, r)
/** Clear in the middle and bright at the edges, as real glass is. */
export const glass = (tint = '#EAF3FF', see = 0.07) => dress(phy({ color: tint, transparent: true, opacity: see, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, side: DoubleSide, depthWrite: false, specularIntensity: 1 }), { normal: 'float f=1.-abs(dot(normal,normalize(vViewPosition))); diffuseColor.a=mix(diffuseColor.a,.8,pow(f,2.6));' }, 'glass')
export const ruby = () => phy({ color: '#D3123F', roughness: 0.06, clearcoat: 1, emissive: '#7A0420', emissiveIntensity: 0.5 })
export const enamel = (color: string, rough = 0.22) => phy({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.08 })
