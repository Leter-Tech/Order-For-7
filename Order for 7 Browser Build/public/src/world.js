import * as T from 'three';
import {home} from './route.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const vec=(x,y,z)=>new T.Vector3(x,y,z);
export const floor=20.63;

export async function makeWorld(parent) {
  const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:typeof __AFTER_QA__!=='undefined'&&__AFTER_QA__});
  renderer.setPixelRatio(.81);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.96;
  parent.append(renderer.domElement);
  const scene=new T.Scene();
  scene.background=new T.Color(0x101b21);
  scene.fog=new T.FogExp2(0x202c32,.047);
  const camera=new T.PerspectiveCamera(65,1,.025,85);
  const resize=()=>{
    const w=parent.clientWidth, h=parent.clientHeight;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
  };
  addEventListener('resize',resize);resize();
  const loader=new GLTFLoader();
  const [shop,prep,people,truckAsset]=await Promise.all(['shop','prep','people','truck'].map(n=>loader.loadAsync('assets/'+n+'.glb')));
  scene.add(shop.scene);
  const node=i=>shop.scene.getObjectByName('s'+i);
  const prop=i=>prep.scene.getObjectByName('p'+i);
  const clone=(i,position)=>{
    const obj=prop(i).clone();
    obj.position.copy(position);scene.add(obj);return obj;
  };

  const truck=new T.Group();truck.add(truckAsset.scene);scene.add(truck);
  truck.position.set(home[0],20.865,home[1]);
  const carLamps=[];
  for(const x of [-.71,.71]){
    const light=new T.SpotLight(0xffdbb0,100,32,.46,.56,1.65);
    light.position.set(x,.62,-2.06); light.target.position.set(x*.75,-.33,-23);
    truck.add(light,light.target);carLamps.push(light);
    const tail=new T.PointLight(0xe53920,5,5,2);
    tail.position.set(x,.5,2.4);truck.add(tail);
  }
  const roofGlow=new T.PointLight(0xffa966,4,4,2);
  roofGlow.position.set(0,2.1,-.34);truck.add(roofGlow);
  const wheels=[];
  const wheelPrefix='4016_12880';
  truck.updateMatrixWorld(true);
  const wheelGroups=new Set();
  truckAsset.scene.traverse(o=>{
    if(!o.isMesh)return;
    if(o.material.isMeshStandardMaterial){o.material.metalness=Math.min(.5,o.material.metalness);o.material.roughness=Math.max(.46,o.material.roughness);}
    if(o.material.name.includes('DarkTint')){o.material.transmission=0;o.material.transparent=true;o.material.opacity=.68;}
    if(o.parent.name.startsWith(wheelPrefix))wheelGroups.add(o.parent);
  });
  for(const source of wheelGroups){
    const center=truck.worldToLocal(source.getWorldPosition(vec(0,0,0)));
    const steering=new T.Group(), axle=new T.Group();
    steering.position.copy(center);truck.add(steering);steering.add(axle);
    axle.attach(source);
    wheels.push({steering,axle,front:center.z<0});
  }
  function rollWheels(spin,steer=0){
    for(const wheel of wheels){
      wheel.axle.rotation.x=-spin;
      wheel.steering.rotation.y=wheel.front?steer:0;
    }
  }
  function civilian(index,position,heading){
    people.scene.updateMatrixWorld(true);
    const source=people.scene.getObjectByName('p'+index).children[0], g=new T.Group();
    const mesh=source.clone();mesh.matrix.copy(source.matrixWorld);mesh.matrixAutoUpdate=false;g.add(mesh);
    const b=new T.Box3().setFromObject(g,true), c=b.getCenter(vec(0,0,0));
    mesh.matrix.premultiply(new T.Matrix4().makeTranslation(-c.x,-b.min.y,-c.z));
    g.position.copy(position);g.scale.setScalar(1.79/Math.max(.1,b.max.y-b.min.y));g.rotation.y=heading;g.visible=false;scene.add(g);return g;
  }
  const poles=[[-11,-32],[-19,-43],[-39,-44],[-58,-45],[-68,-49],[-7,-52],[-12,-12],[-96,-9],[-94,25],[-73,48],[-54,47],[-30,48],[6,82],[8,65],[54,51],[74,49],[94,23],[94,-17],[82,-45],[44,-47],[26,-8]];
  const cityLights=Array.from({length:2},()=>new T.PointLight(0xc0d7e6,36,19,2));
  scene.add(...cityLights);
  let nearPoles='';
  function lightStreet(){
    const {x,z}=camera.position;
    const near=poles.slice().sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z)).slice(0,2);
    const key=String(near);if(nearPoles===key)return;nearPoles=key;
    near.forEach(([a,b],i)=>{cityLights[i].position.set(a,25.8,b);cityLights[i].color.set(b<-37?0xc0d7e6:0xd9a769);});
  }
  const signGlow=new T.PointLight(0xfadeb7,17,10,2);signGlow.position.set(-14.5,24,-18.6);scene.add(signGlow);
  const room=new T.HemisphereLight(0xe3e4d2,0x8e755d,.59);
  scene.add(room);
  const street=new T.PointLight(0x8cbbd6,51,22,2);
  street.position.set(-11,25.7,-17.2);
  scene.add(street);
  const red=new T.PointLight(0xc66246,13,12,2);
  red.position.set(-13.6,22.7,-21.6);scene.add(red);
  const windowGlow=new T.DirectionalLight(0xb2d4ea,.34);
  windowGlow.position.set(-6,26,-20);scene.add(windowGlow);
  const fixtures=[];
  for(let i=578;i<=582;i++){
    const base=node(i);
    const light=new T.SpotLight(i===582 ? 0xe1eddf : 0xf3d9b4,53,9,1.16,.52,1.5);
    light.position.copy(base.position).y-=.06;
    light.target.position.set(light.position.x,floor,light.position.z);
    scene.add(light,light.target);
    const glow=new T.Mesh(new T.PlaneGeometry(.89,.89), new T.MeshBasicMaterial({color:0xffebc1}));
    glow.rotation.x=Math.PI*.5;glow.position.copy(base.position).y-=.039;
    scene.add(glow);
    fixtures.push({light,glow});
  }
  const counterLight=new T.PointLight(0xe9f4de,5.8,6,2);
  counterLight.position.set(-24.28,23,-18.2);scene.add(counterLight);
  const coolerLight=new T.PointLight(0xd7efd9,5.4,4.7,2);
  coolerLight.position.set(-23.26,22.22,-19.88);scene.add(coolerLight);
  const ovenLight=new T.PointLight(0xff7230,0,2.5,2);
  ovenLight.position.set(-26.04,22.02,-17.13);scene.add(ovenLight);
  const fridgeLight=new T.PointLight(0xc4d9c6,0,2,2);
  fridgeLight.position.set(-26.16,22.46,-20.34);scene.add(fridgeLight);
  const phoneLight=new T.PointLight(0xf39b64,.4,2,2);
  phoneLight.position.set(-25.08,22.26,-19.04);scene.add(phoneLight);

  const materials=new Set();
  shop.scene.traverse(obj=>{
    if(!obj.isMesh)return;
    const m=obj.material;
    if(materials.has(m))return;
    materials.add(m);
    if(m.name==='Glass'){
      m.transmission=0;m.transparent=true;m.opacity=.105;
      m.color.set(0xa3c4c5);m.roughness=.17;m.depthWrite=false;
      m.side=T.DoubleSide;
    }
    if(m.isMeshStandardMaterial){
      m.envMapIntensity=.42;
      if(m.metalness>.55)m.metalness=.53;
      if(m.name==='Road'){
        m.roughness=.37;
        m.color.multiplyScalar(.77);
      }
    }
  });
  const wet=new T.Mesh(new T.PlaneGeometry(16,36),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{elapsed:{value:0}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float elapsed; varying vec2 v;
      void main(){vec2 p=v-vec2(.16,.47);p*=vec2(1.,3.9);
      float broad=exp(-length(p*vec2(1.35,2.))*5.);
      float grit=.65+.35*sin(v.y*610.+sin(v.x*182.)*4.+elapsed*3.);
      float spill=exp(-abs(p.y+.12)*8.)*exp(-max(p.x+.04,0.)*7.)*grit;
      gl_FragColor=vec4(mix(vec3(.17,.26,.29),vec3(.72,.51,.28),spill), max(broad*.18,spill*.22));}`,
  }));
  wet.rotation.x=-Math.PI*.5;wet.position.set(-7.86,20.644,-17.9);scene.add(wet);

  const drops=1280, rainGeometry=new T.BufferGeometry(), rainPositions=new Float32Array(drops*6);
  const seeds=Array.from({length:drops},()=>[Math.random()*42-21,20.63+Math.random()*11,Math.random()*54-27,5+Math.random()*9,.17+Math.random()*.3]);
  rainGeometry.setAttribute('position',new T.BufferAttribute(rainPositions,3).setUsage(T.DynamicDrawUsage));
  const rainfall=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:0xa5c2d1,transparent:true,opacity:.32,depthWrite:false}));
  rainfall.frustumCulled=false;scene.add(rainfall);

  const dropsOnGlass=new T.Mesh(new T.PlaneGeometry(4.52,2.66),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{elapsed:{value:0}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float elapsed;varying vec2 v;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      vec2 p=v*vec2(140.,72.);p.y+=elapsed*(5.5+hash(vec2(floor(p.x),0.))*4.);
      vec2 i=floor(p),f=fract(p);
      float a=hash(i);
      float streak=(1.-smoothstep(.02,.105,abs(f.x-(.2+.55*a))))*pow(f.y,4.)*step(.91,a);
      float dotty=(1.-smoothstep(.04,.115,length(fract(v*vec2(181.,102.))-.5)))*step(.92,hash(floor(v*vec2(181.,102.))));
      gl_FragColor=vec4(.48,.63,.67,streak*.33+dotty*.16);
    }`,
  }));
  dropsOnGlass.rotation.y=Math.PI*.5;dropsOnGlass.position.set(-15.93,22.06,-18.58);scene.add(dropsOnGlass);

  const pivots=new Map();
  for (const [index,axis] of [[263,'x'],[264,'x'],[277,'y'],[278,'y'],[280,'y'],[281,'y'],[575,'y'],[576,'y']]){
    const obj=node(index), parent=obj.parent, joint=new T.Group();
    joint.position.copy(obj.position);joint.quaternion.copy(obj.quaternion);
    parent.add(joint);joint.add(obj);
    obj.position.set(0,0,0);obj.quaternion.identity();
    // The original mesh can have signed scale. Rotate the hinge before applying that scale.
    pivots.set(index,{joint,base:joint.quaternion.clone(),axis:axis==='x'?vec(1,0,0):vec(0,1,0)});
  }
  function hinge(index,value) {
    const {joint,base,axis}=pivots.get(index);
    joint.quaternion.multiplyQuaternions(base,new T.Quaternion().setFromAxisAngle(axis,value));
  }

  const obstacleIds=[...Array.from({length:12},(_,i)=>228+i),265,266,275,276,279,282,288,367,370,594];
  scene.updateMatrixWorld(true);
  const blockers=obstacleIds.map(i=>new T.Box3().setFromObject(node(i)));
  const block=(xmin,xmax,zmin,zmax)=>new T.Box3(vec(xmin,floor,zmin),vec(xmax,24,zmax));
  blockers.push(block(-25.44,-25.27,-20.95,-18.79));
  function canWalk(x,z,outside) {
    const radius=.17;
    if(z< -20.94+radius || z> -16.23-radius || x< -31.73+radius || x>(outside?-13.9:-16.04-radius))return false;
    if(x> -16.23 && outside && (z< -19.36 || z> -17.81))return false;
    return !blockers.some(({min,max})=>x>min.x-radius&&x<max.x+radius&&z>min.z-radius&&z<max.z+radius);
  }

  const zones={dining:true,counter:true,kitchen:true};
  function paint(time,{flash=0,loss=0,morning=0,inFridge=false,oven=false,fridge=false,phone=false,outdoor=false,headlights=true,dry=false}={}) {
    lightStreet();
    rainfall.visible=!dry;dropsOnGlass.visible=!dry;
    scene.background.set(dry?0x88949c:0x101b21);
    scene.fog.color.set(dry?0x969da0:0x202c32);scene.fog.density=dry?.027:.047;
    for(let i=0;i<seeds.length;i++){
      const [x,y,z,s,l]=seeds[i], height=20.65+((y-20.65-time*s)%11+11)%11, j=i*6;
      const drift=-(height-20.65)*.13;
      const rx=x+(outdoor?Math.round(camera.position.x/12)*12:-3)+drift*.38,rz=z+Math.round(camera.position.z/13)*13+drift;
      const inside=rx<-16 && rx>-35.5 && rz>-26 && rz<-15.9;
      rainPositions.set([rx,inside?-9:height,rz,rx+.04,inside?-9:height+l,rz-.12],j);
    }
    rainGeometry.attributes.position.needsUpdate=true;
    dropsOnGlass.material.uniforms.elapsed.value=time;
    wet.material.uniforms.elapsed.value=time;
    room.intensity=(.43 + .58*morning)*(1-loss*.78) + flash*.22;
    windowGlow.intensity=.33 + morning*.69 + flash*1.4;
    street.intensity=43 + flash*110;
    for(const light of carLamps)light.intensity=headlights&&!dry?110:0;
    for(let i=0;i<fixtures.length;i++){
      const {light,glow}=fixtures[i];
      const lit = i<2 ? zones.dining : i<4 ? zones.counter : zones.kitchen;
      light.intensity=lit ? (i<2?39:48)*(1-loss*.94) : 0;
      glow.material.color.set(lit && loss<.72 ? 0xffedc9 : 0x363b39);
    }
    counterLight.intensity=zones.counter ? 6*(1-loss):1.5;
    coolerLight.intensity=6*(1-loss*.6);
    ovenLight.intensity=oven ? 5.2+Math.sin(time*13)*.28:0;
    fridgeLight.intensity=fridge ? (inFridge?.35:3.1) : 0;
    phoneLight.intensity=phone ? (Math.sin(time*17)>.1 ? 2.4 : .1) : .1;
    renderer.render(scene,camera);
  }

  return {renderer,scene,camera,node,prop,clone,hinge,canWalk,paint,zones,truck,rollWheels,civilian};
}
