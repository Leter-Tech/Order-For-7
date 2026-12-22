import * as T from 'three';
import {vec} from './world.js';
import {stops} from './route.js';

export const children=['Owen Bell','Mia Reyes','Isaac Cole','Nora Vale','Leo Park','Ana Flores'];
const image=async name=>(await new T.TextureLoader().loadAsync('assets/'+name+'.jpg')).image;
export async function makePapers(scene){
  await document.fonts.load('24px Elite');
  const [thermal,old,portraits]=await Promise.all(['receipt','paper','portraits'].map(image));
  function page(w,h,source){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
    ctx.drawImage(source,0,0,w,h);return [c,ctx];
  }
  function text(ctx,line,x,y,size=22,font='Elite',color='#27221c'){
    ctx.font=size+'px '+font;
    while(ctx.measureText(line).width>ctx.canvas.width-x-30&&size>14){size--;ctx.font=size+'px '+font;}
    ctx.fillStyle=color;ctx.fillText(line,x,y);
  }
  const [receipt,r]=page(328,618,thermal);
  const type=(line,y,size=21)=>text(r,line,25,y,size,'monospace');
  type('WEST END PIZZA',48,30);type('ORDER #071   11:43 PM',82);
  type('----------------------',113);type('7 x Large Pepperoni',145);
  type('PAID / TIP     $100.00',176,19);type('----------------------',210);
  stops.forEach(({name},i)=>type(`0${i+1}  ${name}`,245+i*38));
  type('----------------------',517);type('Birthday delivery.',550);
  type('One box at each door.',579);
  const [reverse,b]=page(328,618,thermal);
  function lines(ctx,copy,x,y,step,size=22){
    copy.forEach((line,i)=>text(ctx,line,x,y+i*step,size));
  }
  lines(b,['Box 7 is yours.','Eat it there','while it’s hot.','','A little thank-you','for working so late.'],29,198,40,24);
  const [poster,m]=page(620,770,old);
  text(m,'MISSING',37,94,91,'Elite','#581d20');
  text(m,'SIX CHILDREN',39,142,36);
  text(m,'LAST SEEN OCTOBER 28–30, 1998',39,179,23);
  const cw=portraits.width/4,ch=portraits.height/2;
  children.slice(0,6).forEach((name,i)=>{
    const x=39+(i%3)*185,y=216+Math.floor(i/3)*169;
    m.drawImage(portraits,(i%4)*cw+2,Math.floor(i/4)*ch+2,cw-4,ch-4,x,y,145,120);
    text(m,name,x,y+144,21);
  });
  text(m,'$10,000 REWARD',39,606,38,'Elite','#581d20');
  text(m,'Contact West End Police · Case 98-104',39,649,22);
  text(m,'IF YOU SAW ANYTHING, PLEASE CALL.',39,710,25);

  const artNames=['news-morning','news-missing','news-witness','case-search','ritual-six','ritual-seven','case-notes'];
  const art=await Promise.all(artNames.map(image));
  const [news,timeline,escape,ritual,firstPage,secondPage,unsolved]=art.map(source=>page(source.width,source.height,source)[0]);
  const pages={receipt,poster,news,reverse,timeline,escape,ritual,firstPage,secondPage,unsolved};
  function invitation(index,position,wall){
    const [c,ctx]=page(250,206,thermal);
    text(ctx,'YOU’RE INVITED',24,46,24,'Elite','#60322c');
    text(ctx,children[index],24,84,22);
    text(ctx,'7',108,157,66,'Elite','#582529');
    return physical(c,.28,.23,position,wall);
  }
  function physical(canvas,w,h,pos,wall=null){
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.95,side:T.DoubleSide}));
    if(wall)mesh.rotation.y=Math.atan2(-wall[0],-wall[1]);else mesh.rotation.x=-Math.PI/2;
    mesh.position.copy(pos);scene.add(mesh);return mesh;
  }
  const ticket=physical(receipt,.145,.285,vec(-22.88,21.661,-18.64));
  const newspaper=physical(news,.37,.447,vec(-22.86,21.664,-18.68));newspaper.visible=false;
  const picture=key=>pages[key].toDataURL('image/jpeg',.94);
  const [folder]=page(280,195,old);
  text(folder.getContext('2d'),'CASE 98-104',31,104,29);
  return {ticket,newspaper,reverse,picture,invitation,folderAt(pos){return physical(folder,.44,.31,pos);},posterAt(pos,wall){return physical(poster,.60,.76,pos,wall);},
    };
}
