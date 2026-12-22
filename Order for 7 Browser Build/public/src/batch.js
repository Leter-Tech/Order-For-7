import * as T from 'three';
import {vec} from './world.js';

export function makeBatch(world,p){
  const {scene}=world;
  const positions=Array.from({length:7},(_,i)=>vec(-29.39-(i%4)*.30,21.568,-16.75-Math.floor(i/4)*.29));
  // Keep the cutter, roller and grater behind the two rows of trays.
  world.node(283).position.set(-29.49,21.616,-16.60);
  world.node(242).position.z=-16.60;
  world.node(240).position.x=-30.68;
  const material=new T.MeshStandardMaterial({color:0xb4a9a0,roughness:.59,metalness:.4});
  const disc=new T.CylinderGeometry(.097,.101,.02,25);
  const panGeometry=new T.CylinderGeometry(.105,.105,.012,25);
  const sauceMaterial=new T.MeshStandardMaterial({color:0xa74027,roughness:.82});
  const doughMaterial=new T.MeshStandardMaterial({color:0xd5b382,roughness:.91});
  const samples=[], pans=[], boxes=[];
  const baseGeometry=p.box.children[0];
  const panel=p.lid.children[0];
  for(let i=0;i<7;i++){
    const raw=new T.Mesh(disc,doughMaterial), sauce=new T.Mesh(disc,sauceMaterial);
    raw.scale.y=.8;sauce.scale.set(.87,.25,.87);
    const cheese=p.withCheese.clone(), meat=p.pizza.clone();
    const [x,y,z]=positions[i].toArray();
    cheese.scale.multiplyScalar(.43);meat.scale.multiplyScalar(.43);
    scene.add(cheese,meat,raw,sauce);
    const pan=new T.Mesh(panGeometry,material);
    pan.position.set(x,y+.009,z);scene.add(pan);
    raw.position.set(x,y+.023,z);sauce.position.set(x,y+.035,z);
    cheese.position.set(x,y+.030,z);meat.position.set(x,y+.030,z);
    [pan,raw,sauce,cheese,meat].forEach(o=>o.visible=false);
    samples.push([raw,sauce,cheese,meat]);pans.push(pan);

    const box=new T.Group(), hinge=new T.Group();
    const base=baseGeometry.clone(), cover=panel.clone();
    hinge.position.copy(p.lid.position);
    hinge.add(cover);box.add(base,hinge);
    const canvas=document.createElement('canvas');canvas.width=128;canvas.height=96;
    const print=canvas.getContext('2d');
    print.fillStyle='#e3d6b5';print.fillRect(0,0,128,96);
    print.fillStyle='#703735';print.font='18px monospace';print.fillText('ORDER 71',17,21);
    print.fillStyle='#322625';print.font='64px Elite';print.fillText(String(i+1),47,77);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;
    const label=new T.Mesh(new T.PlaneGeometry(.153,.114),new T.MeshStandardMaterial({map,roughness:1,side:T.DoubleSide}));
    label.rotation.x=-Math.PI/2;label.position.set(.126,.070,.035-hinge.position.z);hinge.add(label);
    const edge=label.clone();
    edge.geometry=new T.PlaneGeometry(.089,.067);
    edge.rotation.set(0,0,0);edge.position.set(.12,.039,.258);box.add(edge);
    edge.scale.y=.78;
    const innerLabel=label.clone();
    innerLabel.position.set(.126,.034,.035);box.add(innerLabel);
    innerLabel.visible=false;
    label.visible=edge.visible=false;
    box.userData={hinge,label,innerLabel,edge};
    box.rotation.y=Math.PI;box.visible=false;scene.add(box);boxes.push(box);
  }
  function change(stage,first=0,last=7){
    for(let i=first;i<last;i++){
      const [raw,sauce,cheese,meat]=samples[i];
      pans[i].visible=stage>=0;
      raw.visible=stage===0||stage===1;sauce.visible=stage===1;
      cheese.visible=stage===2;meat.visible=stage===3;
    }
  }
  function setBox(box,position,yaw=Math.PI){
    box.position.copy(position);box.rotation.set(0,yaw,0);box.scale.setScalar(1);
    box.visible=true;
  }
  function openBox(index,position,tween){
    const box=boxes[index], {hinge,label,innerLabel,edge}=box.userData;
    setBox(box,position,0);
    label.visible=edge.visible=false;innerLabel.visible=false;
    tween('hinge'+index,0,-1.62,.35,value=>{hinge.rotation.x=value;});
  }
  function labelBox(index,pie,position,stack,tween,schedule,fx){
    const box=boxes[index], {hinge,label,edge}=box.userData;
    tween('hinge'+index,hinge.rotation.x,0,.36,value=>{hinge.rotation.x=value;});
    schedule(.38,()=>{
      pie.visible=false;label.visible=edge.visible=true;fx('stamp',position,.64);
      tween('stack'+index,0,1,.42,t=>{
        box.position.lerpVectors(position,stack,t);
        box.position.y+=Math.sin(t*Math.PI)*.10;
      });
    });
  }
  function place(i,position,{open=false,yaw=Math.PI,scale=1}={}){
    const box=boxes[i];setBox(box,position,yaw);box.scale.setScalar(scale);
    box.userData.hinge.rotation.x=open?-1.48:0;box.userData.label.visible=box.userData.edge.visible=true;box.userData.innerLabel.visible=open;
    return box;
  }
  function echo(i,position,yaw){
    const source=boxes[i], echo=new T.Group(); for(const child of source.children)echo.add(child.clone());
    echo.position.copy(position);echo.rotation.y=yaw;echo.visible=true;
    echo.children[1].rotation.x=-1.48;scene.add(echo);return echo;
  }
  return {change,openBox,labelBox,place,echo,boxes,samples,positions};
}
