import * as T from 'three';
import {vec,floor} from './world.js';

export async function makeProps(world){
  const {scene,node,clone}=world;
  const copy=(id)=>{const o=node(id).clone();scene.add(o);return o;};
  function seat(o,x,y,z){
    o.position.set(0,0,0);o.updateMatrixWorld(true);
    const b=new T.Box3().setFromObject(o,true),c=b.getCenter(vec(0,0,0));
    o.position.set(x-c.x,y-b.min.y,z-c.z);return o;
  }
  const board=vec(-29.355,21.591,-16.852);
  const chamber=vec(-26.075,21.936,-16.838);
  const sauce=seat(clone(32,vec(0,0,0)),-28.98,21.59,-16.39);
  const cheese=seat(clone(33,vec(0,0,0)),-29.48,21.59,-16.39);
  const meat=seat(clone(35,vec(0,0,0)),-29.95,21.59,-16.39);
  const dough=clone(40,vec(0,0,0));seat(dough,-26.43,21.49,-20.35);
  const pale=clone(40,vec(0,0,0));
  pale.scale.multiply(vec(1.24,.14,1.24));seat(pale,board.x,board.y,board.z);
  const spread=new T.Mesh(new T.CircleGeometry(.137,40),new T.MeshStandardMaterial({color:0x96391f,roughness:.82}));
  spread.rotation.x=-Math.PI/2;spread.position.copy(board).y+=.018;scene.add(spread);
  const withCheese=seat(clone(131,vec(0,0,0)),board.x,board.y,board.z);
  const pizza=clone(138,vec(0,0,0));pizza.scale.multiplyScalar(.77);
  withCheese.scale.multiplyScalar(.77);seat(withCheese,board.x,board.y,board.z);
  function pizzaAt(pos){seat(pizza,pos.x,pos.y,pos.z);}
  pizzaAt(board);
  pizza.visible=withCheese.visible=pale.visible=spread.visible=false;

  // The large shell is the hinged lid. The inset square is the base.
  const original=clone(120,vec(0,0,0)), bottom=original.getObjectByName('p119');
  const box=new T.Group(), lid=new T.Group();
  const size=1.91;
  const panel=original.clone(false);
  panel.position.set(0,.056,.258*size);panel.rotation.set(0,0,0);panel.scale.setScalar(size);
  lid.position.set(0,0,-.129*size);lid.add(panel);
  const base=bottom.clone();
  base.position.set(0,.0155*size,0);base.rotation.set(0,0,0);base.scale.setScalar(size);
  box.add(base,lid);scene.add(box);scene.remove(original);
  const pack=vec(-29.97,21.585,-16.77);
  box.position.copy(pack);box.rotation.y=Math.PI;box.visible=false;
  function packPizza(){pizzaAt(box.position.clone().add(vec(0,.029,0)));}

  const dish1=node(375),dish2=node(544), cup1=node(530),cup2=node(545);
  const dirtyAt=[vec(-19.34,21.57,-17.18),vec(-17.27,21.57,-20.27)];
  const sink=vec(-30.10,21.55,-20.46);
  const washed=seat(copy(375),-30.10,21.304,-20.46);washed.visible=false;
  const cans=[node(306),node(307)];
  const canShelves=cans.map(can=>can.position.clone());
  cans.forEach((can,i)=>seat(can,-24.56+i*.18,21.652,-20.24));
  const keys=new T.Group();keys.position.set(-22.99,21.659,-18.71);
  const metal=new T.MeshStandardMaterial({color:0x8b8272,roughness:.48,metalness:.48});
  const hoop=new T.Mesh(new T.TorusGeometry(.027,.0034,6,18),metal);hoop.rotation.x=-Math.PI/2;keys.add(hoop);
  const fob=new T.Mesh(new T.BoxGeometry(.040,.009,.065),new T.MeshStandardMaterial({color:0x493027,roughness:.82}));
  fob.position.set(.015,.004,.054);fob.rotation.y=-.28;keys.add(fob);
  const blade=new T.Mesh(new T.BoxGeometry(.016,.004,.071),metal);
  blade.position.set(.055,.003,-.009);blade.rotation.y=-1.13;keys.add(blade);scene.add(keys);

  await document.fonts.load('24px Elite');
  const paperTexture=await new T.TextureLoader().loadAsync('assets/paper.jpg');
  const paperImage=paperTexture.image;
  paperTexture.dispose();
  function note(name,lines,at,angle){
    const canvas=document.createElement('canvas');canvas.width=420;canvas.height=540;
    const pen=canvas.getContext('2d');
    pen.drawImage(paperImage,0,0,420,540);pen.fillStyle='#60372a';pen.font='30px Elite';pen.fillText(name,47,84);
    pen.fillRect(47,106,315,2);pen.fillStyle='#3a2418';pen.font='24px Elite';
    lines.forEach((line,i)=>pen.fillText(line,47,158+i*43));
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mesh=new T.Mesh(new T.PlaneGeometry(.23,.296),new T.MeshStandardMaterial({map,roughness:.9,side:T.DoubleSide}));
    mesh.rotation.set(-Math.PI/2,0,angle);mesh.position.copy(at);scene.add(mesh);return mesh;
  }
  const boss=['One prepaid order left.','Clean up the tables.','Lock up when you go.','','Check the booths before','you lock up.','– Boss'];
  const ticket=['PREPAID     11:43 PM','1 small pepperoni','','Gray shutter past the light.','Leave at the shutter.'];
  const bossNote=note('CLOSING',boss,vec(-22.873,21.657,-18.855),-.15);
  const ticketNote=note('#31',ticket,vec(-22.903,21.657,-18.568),.1);

  const stamp=document.createElement('canvas');stamp.width=128;stamp.height=256;
  const ink=stamp.getContext('2d');
  ink.fillStyle='#211a16';
  for(let i=0;i<16;i++){
    const y=16+i*13, width=y<115?64-Math.abs(y-59)*.45:49-(y-115)*.06;
    ink.globalAlpha=.46+Math.sin(i*32)*.19;
    ink.fillRect(64-width/2,y,width,7);
  }
  const tread=new T.CanvasTexture(stamp);
  const prints=[];
  [[-16.65,-18.9,.67],[-17.24,-18.53,.72],[-17.9,-18.79,.63],[-18.48,-18.67,.79]].forEach(([x,z,a])=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(.115,.28),new T.MeshBasicMaterial({map:tread,transparent:true,opacity:a,depthWrite:false}));
    mesh.position.set(x,floor+.005,z);mesh.rotation.set(-Math.PI/2,0,Math.PI/2);mesh.visible=false;scene.add(mesh);prints.push(mesh);
  });
  return {board,chamber,sauce,cheese,meat,dough,pale,withCheese,pizza,pizzaAt,spread,
    pack,box,lid,packPizza,dish1,dish2,cup1,cup2,dirtyAt,sink,washed,cans,canShelves,keys,
    boss,ticket,bossNote,ticketNote,prints};
}
