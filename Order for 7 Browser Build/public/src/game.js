import * as T from 'three';
import {makeWorld,vec,floor} from './world.js';
import {makeProps} from './props.js';
import {makeSound} from './sound.js';
import {makePapers} from './papers.js';
import {makeBatch} from './batch.js';
import {routes,stops,journalist} from './route.js';

const $=id=>document.getElementById(id);
const screens=['menu','pause','settings','end','error'];
const show=id=>screens.forEach(name=>$(name).hidden=name!==id);
const fade=(on,seconds=.65)=>{$('black').style.transitionDuration=seconds+'s';$('black').style.opacity=on?1:0;};
const qa=typeof __AFTER_QA__!=='undefined'&&__AFTER_QA__&&location.search.includes('qa');
const sound=makeSound();

async function boot(){
  const world=await makeWorld($('world'));
  const {scene,camera,node,hinge,paint,zones,canWalk,truck,rollWheels,civilian}=world;
  const p=await makeProps(world);
  const papers=await makePapers(scene), batch=makeBatch(world,p);
  p.ticketNote.visible=false;
  await sound.load();
  const eye=floor+1.58, up=vec(0,1,0), euler=new T.Euler(0,0,0,'YXZ');
  const forward=vec(0,0,0), vector=vec(0,0,0), keys=new Set();
  let sensitivity=1, typed=null;
  const leave=vec(-16.04,21.74,-18.56);
  const fridge=vec(-26.32,21.82,-19.99), oven=vec(-26.06,22.06,-17.10);
  const boss=civilian(5,vec(-16.48,floor,-18.46),Math.PI);
  const pig=civilian(127,vec(28,floor,-8.5),0);
  const locations=stops.map(s=>({...s,pos:vec(s.drop[0],floor,s.drop[1]),center:vec(s.curb[0],floor,s.curb[1])}));
  const lot=locations[6].pos;
  const archivePlace=vec(journalist.drop[0],20.637,journalist.drop[1]);
  const reporter=civilian(29,archivePlace.clone().add(vec(1.0,0,-.05)),-Math.PI/2);
  const reporterMark=reporter.position.clone().add(vec(0,1.3,0));
  const archiveFolder=papers.folderAt(archivePlace);
  archiveFolder.visible=false;
  const phone=node(385).getWorldPosition(vec(0,0,0));
  let boxEcho, ringing=false, nextRing=0;
  const marker=new T.Mesh(new T.RingGeometry(1.02,1.09,36),new T.MeshBasicMaterial({color:0xf4b881,transparent:true,opacity:.61,depthWrite:false,side:T.DoubleSide}));
  marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);
  const stopLights=locations.slice(0,6).map((location,i)=>{
    const light=new T.PointLight(i<2?0xf5bb74:0xb9ccd0,0,8,1.65);
    light.position.copy(location.pos).add(vec(-.33,2.9,.44));scene.add(light);return light;
  });
  const lotLamp=new T.PointLight(0xe1b188,27,15,1.9);
  lotLamp.position.copy(lot).add(vec(-1,3.7,0));scene.add(lotLamp);
  locations.slice(2,4).forEach((v,i)=>papers.invitation(i+2,v.pos.clone().add(vec(v.wall[0]*.26,1.31,v.wall[1]*.26)),v.wall));
  const posterPlace=vec(32.5,22.06,-8.48);
  const poster=papers.posterAt(posterPlace,[1,0]);
  poster.visible=false;
  let leg=0,path=routes[0],pathLength=path.getLength(),morning=false, scaring=false;
  let packReady=0, lotDropAt=0, lotSeen=false, afterPaper=null;
  let mode='gate', phase='shop', pausedFrom='walk', settingsFrom='menu', step=0, time=0, last=performance.now();
  let music=0, creepy=false, flash=0, darkness=0, ovenOn=false, fridgeOn=false, quiet=false;
  let nextThunder=29, bakeReady=0, bakeChimed=false, foot=0, camKick=0, walked=0, mixUntil=0;
  let driving=false, captured=false, clickBeforeLock=0,  doorOpen=false;
  let distance=0, speed=0, axle=0, currentAim=null, fastQA=qa, used=0;
  const tweens=new Map(), angles=new Map(), events=[];
  const line=(v,sec=3)=>{typeText($('subtitle'),v);captionUntil=time+sec;};
  let captionUntil=0;
  const at=(delay,run)=>{events.push({when:time+delay,run});events.sort((a,b)=>a.when-b.when);};
  function move(key,from,to,duration,apply){
    tweens.set(key,{at:time,from,to,duration,apply});
  }
  function door(id,to,duration=.65){
    move(id,angles.get(id)||0,to,duration,v=>{hinge(id,v);angles.set(id,v);});
  }
  function doors(open){
    doorOpen=open;door(575,open?1.13:0);door(576,open?1.13:0);
  }
  function spatial(name,pos,gain=.55,extra={}){
    vector.copy(pos).sub(camera.position);
    const range=vector.length(), horizontal=vec(forward.z,0,-forward.x).normalize();
    sound.play(name,{pan:T.MathUtils.clamp(-vector.dot(horizontal)/Math.max(1,range),-.89,.89),gain:gain/(1+.20*Math.max(0,range-1)),...extra});
  }
  const effects=(key,pos,gain,extra)=>spatial(key,pos,gain,extra);
  function paper(name,content,key,onClose=null){
    afterPaper=onClose;$('read').classList.remove('zoomed');
    mode='paper';keys.clear();release();
    $('hud').hidden=true;$ ('paperTitle').textContent=name;$('paperText').textContent=content.join('\n');
    const image=$('paperImage');image.hidden=!key;
    $('read').querySelector('article').className=key?'illustrated '+key:'';
    if(key){image.src=papers.picture(key);image.alt=name;}
    $('read').hidden=false;
    $('closePaper').firstChild.nodeValue=key==='unsolved'?'Close file ':onClose?'Next page ':'Put it down ';
    $('closePaper').focus();
    sound.play('paper',{gain:.56});
    const reveal={
      poster:[.24,1.08],news:[.27,.93],reverse:[.38,.78],timeline:[.23,.94],
      escape:[.31,.85],ritual:[.25,.91],firstPage:[.24,1.13],secondPage:[.37,.71],unsolved:[.43,.62],
    }[key];
    if(reveal)revealSound();

  }
  function closePaper(){
    if(mode!=='paper'||sound.isPlaying('reveal'))return;
    $('read').hidden=true;mode='walk';$('hud').hidden=false;
    const advance=afterPaper;afterPaper=null;
    if(advance){advance();return;}
    lock();
  }
  $('closePaper').onclick=closePaper;
  $('paperImage').onclick=()=>$('read').classList.toggle('zoomed');
  let orderAt=0;
  const steps=[];
  function action(text,mark,verb,run,more={}){steps.push({text,mark,verb,run,...more});}
  const here=o=>o.getWorldPosition(vec(0,0,0));
  const hide=(...objects)=>objects.forEach(o=>o.visible=false);
  const showObj=(...objects)=>objects.forEach(o=>o.visible=true);
  function next(){
    step++;orderAt=time;currentAim=null;$('prompt').textContent='';
    const s=steps[step];
    $('task').textContent=s?.text||'';
    $('diary').hidden=!s?.text?.trim();
    s?.enter?.();
  }
  const running=()=>steps[step];
  function finish(s){s.run?.(); next();}
  function use(){
    if(mode==='paper'){closePaper();return;}
    const s=running();
    if(sound.isPlaying('reveal'))return;
    if((mode!=='walk'&&mode!=='drive')||!s||time<used+.19)return;
    if(s.vehicle)return;
    if(!captured||!currentAim||currentAim!==s||(s.ready&&!s.ready()))return;
    used=time;finish(s);
  }

  action('Clear the last table.',p.dirtyAt[0],'Clear dishes',()=>{
    hide(p.dish1,p.cup1,node(531),node(374));effects('plate',p.dirtyAt[0],.67);
  },{radius:.64});
  action('Put the dishes in the kitchen sink.',p.sink,'Set dishes down',()=>{
    showObj(p.washed);effects('plate',p.sink,.71,{rate:.88});
  });
  action('Read the order at the front desk counter.',here(papers.ticket),'Read receipt',()=>paper('Order #071',[],'receipt'),{radius:.50});
  action('Open the kitchen fridge for the dough.',fridge,'Open fridge',()=>{
    door(277,-1.14);door(278,-1.14);fridgeOn=true;effects('slam',fridge,.44,{rate:.71});
  },{radius:.66});
  action('Take the dough from the lower shelf inside the kitchen fridge.',here(p.dough),'Take dough',()=>{
    hide(p.dough);sound.play('equip',{gain:.43});door(277,0,.75);door(278,0,.75);fridgeOn=false;
  },{radius:.46});
  action('Start the mixer.',vec(-28.61,22.01,-20.22),'Mix dough',()=>{
    mixUntil=time+2.2;effects('mixer',vec(-28.6,22,-20.3),.56,{length:2.18,offset:.9});
  },{radius:.61});
  action('Roll out seven bases.',p.board,'Roll dough',()=>{
    const roller=node(283),old=roller.position.z;
    move('roller',old,old-.028,.45,v=>roller.position.z=v);
    batch.change(0);effects('tray',p.board,.62,{rate:1.17});
  },{ready:()=>time>=mixUntil,wait:'Mixer running',radius:.56});
  action('Sauce the seven bases.',here(p.sauce),'Add sauce',()=>{
    batch.change(1);effects('paper',p.board,.37,{rate:.74});
  },{radius:.22});
  action('Add the mozzarella at the prep bench.',here(p.cheese),'Add cheese',()=>{
    batch.change(2);effects('paper',p.board,.38,{rate:1.23});
  },{radius:.23});
  action('Finish with the pepperoni at the prep bench.',here(p.meat),'Add pepperoni',()=>{
    batch.change(3);effects('tray',p.board,.44,{rate:.86});
  },{radius:.24});
  const bottomOven=vec(-26.06,21.68,-17.12);
  const ovenDoors=[263,264];
  const ovenPies=Array.from({length:7},(_,i)=>{
    const pie=batch.samples[i][3].clone();
    pie.position.set(-26.40+(i%4)*.217,i<4?21.944:21.587,-16.88);
    pie.visible=false;scene.add(pie);return pie;
  });
  scene.add(camera);
  const inHand=new T.Group();
  inHand.position.set(.27,-.24,-.57);
  camera.add(inHand);
  function clearHands(){
    for(const item of [...inHand.children])inHand.remove(item);
  }
  function holdProp(source,{equip=true}={}){
    clearHands();
    const item=new T.Group();
    const display=source.isGroup?source.children.map(child=>child.clone()):[source.clone()];
    for(const prop of display){
      if(!source.isGroup){
        prop.position.set(0,0,0);prop.visible=true;
      }
      item.add(prop);
    }
    item.rotation.set(.18,0,.07);inHand.add(item);
    if(equip)sound.play('equip',{gain:.43});
  }
  const prepPie=i=>batch.positions[i].clone().add(vec(0,.047,0));
  const ovenMark=i=>i<4?oven:bottomOven;
  for(let i=0;i<7;i++){
    action('Pick up pizza '+(i+1)+' from the prep slab.',prepPie(i),'Pick up pizza '+(i+1),()=>{
      holdProp(batch.samples[i][3],{equip:false});batch.change(-1,i,i+1);
      effects('tray',prepPie(i),.47,{rate:1.08});
      if(i===0||i===4){door(ovenDoors[i<4?0:1],-1.13);ovenOn=true;}
    },{radius:.20});
    action('Put pizza '+(i+1)+' in the '+(i<4?'top':'lower')+' oven.',ovenMark(i),'Load pizza '+(i+1),()=>{
      clearHands();ovenPies[i].visible=true;effects('tray',ovenMark(i),.58,{rate:.94+i*.017});
      if(i===3||i===6)door(ovenDoors[i<4?0:1],0);
      if(i===6){bakeReady=time+15;ringing=true;nextRing=time;music=0;sound.cue(null);}
    },{radius:.44});
  }
  action('Answer the phone by the front desk counter.',phone,'Answer phone',()=>{
    ringing=false;
    sound.stop('ring');
    dialogue([
      ['You','Hello, this is West End Pizza. How may I help you?'],
      ['', '…'],
      ['You','Hello?'],
      ['Customer','Thanks for ending what I started.'],
      ['You','What?'],
      ['', '…',()=>sound.play('phone-cut',{gain:.4,tag:'phone-cut'})],
      ['You','…Right.'],
      ['You','Probably drunk.'],
      ['You','Just get the order finished.'],
    ],()=>{mode='walk';music=.54;sound.cue('dolltown');});
  },{radius:.65});
  action('Wipe the front desk counter while the pizzas bake.',vec(-22.78,21.68,-18.52),'Wipe front desk counter',()=>{
    hide(node(379));effects('paper',vec(-22.8,21.68,-18.58),.54,{rate:.67});
  },{radius:.55});
  p.cans.forEach((can,i)=>{
    const canSpot=here(can), shelf=p.canShelves[i];
    action(i===0?'Pick up a can beside the soda fountain.':'Pick up the other can.',canSpot,'Pick up can',()=>{
      holdProp(can);hide(can);
      if(i===0)door(280,-1.10);
    },{radius:.25});
    action(i===0?'Put the can on the upper shelf of the drinks cooler.':'Add the other can to the lower shelf.',shelf,'Stock can',()=>{
      clearHands();can.position.copy(shelf);showObj(can);effects('plate',shelf,.50,{rate:1.63-i*.16});
      if(i===1)door(280,0);
    },{radius:.32});
  });
  for(const deck of [0,1]){
    const start=deck===0?0:4,end=deck===0?4:7;
    action('Take the cooked pizzas out of the '+(deck===0?'top':'lower')+' oven.',ovenMark(start),'Unload oven',()=>{
      door(ovenDoors[deck],-1.16);effects('tray',ovenMark(start),.63);
      at(.58,()=>{
        for(let i=start;i<end;i++)ovenPies[i].visible=false;
        batch.change(3,start,end);
        door(ovenDoors[deck],0);
        if(deck===1)ovenOn=false;
      });
    },{ready:()=>time>=bakeReady,wait:'Still baking',radius:.46});
  }

  // Clear the packing counter opposite the prep slab. Keep the press on its lower shelf.
  for(const id of [246,247])node(id).position.y-=.61;
  const packPoint=vec(-28.12,21.577,-20.38);
  const stackPoint=vec(-27.53,21.577,-20.38);
  const boxHeight=.069;
  for(let i=0;i<7;i++){
    const number=i+1, supply=node(593-i), box=batch.boxes[i], pie=batch.samples[i][3];
    action('Pick up an empty pizza box from the stack by the oven.',here(supply),'Pick up empty box',()=>{
      showObj(box);holdProp(box,{equip:false});hide(box,supply);effects('fold',here(supply),.53,{length:.40});
    },{radius:.54});
    action('Put the empty box on the free counter opposite the prep slab.',packPoint,'Set down and open box',()=>{
      clearHands();batch.openBox(i,packPoint,move);effects('fold',packPoint,.57,{length:.46});
    },{radius:.46});
    action('Pick up cooked pizza '+number+' from the prep slab.',prepPie(i),'Pick up cooked pizza',()=>{
      holdProp(pie,{equip:false});batch.change(-1,i,i+1);effects('tray',prepPie(i),.46,{rate:1.08});
    },{radius:.20});
    action('Put the pizza into the open box.',packPoint,'Put pizza in box',()=>{
      clearHands();
      pie.position.copy(packPoint).add(vec(0,.04,0));showObj(pie);
      effects('fold',packPoint,.48,{length:.38});
    },{radius:.46});
    action('Label box '+number+' and stack it.',packPoint,'Label '+number+' and stack',()=>{
      packReady=time+.9;
      const position=stackPoint.clone().add(vec(0,boxHeight*i,0));
      batch.labelBox(i,pie,packPoint,position,move,at,effects);
      effects('fold',packPoint,.52,{length:.46});
    },{radius:.46});
  }
  action('Pick up the seven numbered boxes.',stackPoint.clone().add(vec(0,.27,0)),'Take orders',()=>{
    hide(...batch.boxes);sound.play('equip',{gain:.48});
  },{radius:.62,ready:()=>time>=packReady,wait:'Stacking boxes'});
  action('Take the truck keys by the front desk counter.',here(p.keys),'Take keys',()=>{hide(p.keys);sound.play('equip',{gain:.46});},{radius:.47});
  action('Unlock the front doors.',leave,'Unlock',()=>{doors(true);effects('chime',leave,.40);},{radius:.75});
  action('Load the truck and get in.',truckUse,'Get in',()=>{doors(false);beginDrive(0);sound.play('ignition',{gain:.78});},{radius:.90});

  function truckUse(){
    if(phase==='delivery')return exitPoint().add(vec(0,-.69,0));
    return truck.position.clone().add(vec(-1.16,.79,0));
  }
  function exitPoint(){
    const v=locations[leg]||journalist;
    const axis=vec(1,0,0).applyAxisAngle(up,truck.rotation.y);
    if(axis.dot(vec(v.wall[0],0,v.wall[1]))<0)axis.negate();
    return truck.position.clone().addScaledVector(axis,1.66).setY(eye);
  }
  function walkDelivery(){
    marker.visible=false;
    phase='delivery';driving=false;mode='walk';speed=0;
    placeAt(exitPoint(),locations[leg].pos.clone().add(vec(0,.86,0)));
    lock();
    if(leg<6)sound.play('slam',{gain:.53});
    if(leg===0)spatial('birthday',locations[0].pos.clone().add(vec(0,.9,-1.3)),.64,{filter:1050,tag:'birthday'});
    if(leg===2){
      const echoSpot=locations[2].pos.clone().add(vec(-.82,.007,.34));
      boxEcho=batch.echo(0,echoSpot,Math.PI);
      boxEcho.children[1].rotation.x=0;
    }
    if(leg!==1&&leg<6)stopLights[leg].intensity=leg===0?20:8;
    if(leg===6){
      creepy=false;music=.71;sound.cue('final-approach');lotLamp.intensity=31;
      for(let i=0;i<6;i++){
        const a=-.94+i*.376, atBox=lot.clone().add(vec(.43+Math.cos(a)*1.42,.008,Math.sin(a)*2.18));
        batch.place(i,atBox,{open:true,yaw:Math.PI-a});
      }

    }
  }
  function recognizeBox(){
      placeAt(camera.position,boxEcho.position.clone().add(vec(0,.12,0)));
      creepy=true;music=.65;sound.cue('late-shift');
      dialogue([
        ['You','Wait. That’s Box 1.',revealSound],
        ['You','I left it at North Row. I remember putting it by the door.'],
        ['You','There was birthday music playing inside. Someone was home.'],
        ['You','Did they bring it over here?'],
        ['You','The boss said these people were friends. Maybe the party moved.'],
        ['You','…Still. How did they get here before me?'],
        ['You','Just leave this one and get back in the car.'],
      ],()=>{mode='walk';});
  }
  const chalk=[];
  const chalkMat=new T.MeshBasicMaterial({color:0xbab19b,transparent:true,opacity:.66});
  for(let i=0;i<5;i++){
    const c=new T.Mesh(new T.PlaneGeometry(.47,.019),chalkMat);
    c.rotation.x=-Math.PI/2;c.position.copy(locations[4].pos).add(vec((i-4)*.68,.014,.10));c.visible=false;
    scene.add(c);chalk.push(c);
  }
  for(let i=0;i<7;i++){
    const stop=locations[i];
    const boxSpot=stop.pos.clone();
    boxSpot.y=i===6?20.636:20.635;
    action('Deliver to '+stop.name+'.',null,'Park',walkDelivery,{vehicle:true,ready:()=>leftToGo()<.54&&speed<.72,
      enter:()=>{

        if(i===4)showObj(...chalk);

      }});
    if(i===2)action('Look at the box already outside South Row.',null,'',recognizeBox,{
      observe:()=>boxEcho&&looking(boxEcho.position,1.1,6),fallback:8,
    });
    action('Leave Box '+(i+1)+' at '+stop.name+'.',stop.pos.clone().add(vec(0,.48,0)),'Set down Box '+(i+1),()=>{
      batch.place(i,boxSpot);
      if(i<6)spatial('fold',stop.pos,.67,{length:.72});
      if(i===0)at(.35,()=>{line('You: Birthday music. Guess they’re still celebrating.',4.8);});
      if(i===1)at(.24,()=>{stopLights[i].intensity=24;spatial('switch',stop.pos,.48);});
      if(i===3){at(.42,()=>spatial('breath',stop.pos,.52,{rate:.75,filter:1800,length:2.2}));}
      if(i===4)at(.29,()=>spatial('fold',stop.pos,.74,{rate:.58,filter:1300,length:.9}));
      if(i===5)at(.39,()=>{sound.play('sting',{gain:.17,filter:1400,length:.9});});
      if(i===3||i===4)sound.play('sting',{gain:.16,rate:.83,filter:1500,length:1});
      if(i===6)prepareScare();
    },{radius:.79});
    if(i<6)action('Back to the truck.',truckUse,'Get in',()=>{
      if(i===0)sound.stop('birthday');
      if(i===2)hide(boxEcho);
      stopLights[i].intensity=0;beginDrive(i+1);sound.play('slam',{gain:.58});
    },{radius:.87});
  }
  function prepareScare(){
    lotDropAt=time;
    at(.63,()=>{lotLamp.intensity=0;});
    at(1.24,()=>{
      const dir=forward.clone().setY(0).normalize();
      pig.position.copy(camera.position).addScaledVector(dir,-2.25).setY(floor);
      pig.rotation.y=Math.atan2(dir.x,dir.z)+Math.PI/2;
      flash=.25;
    });
  }
  const scareLight=new T.PointLight(0xe4b69b,0,9,1.7);scene.add(scareLight);
  function jump(){
    scaring=true;mode='cut';keys.clear();quiet=true;subtitleClear();
    const dir=forward.clone().setY(0).normalize();
    pig.position.copy(camera.position).addScaledVector(dir,2.65).setY(floor);
    pig.rotation.y=Math.atan2(dir.z,-dir.x);
    euler.x=-.045;
    showObj(pig);
    scareLight.position.copy(camera.position).add(vec(0,.38,0));scareLight.intensity=40;
    const from=pig.position.clone(), close=camera.position.clone().addScaledVector(dir,.90).setY(floor);
    move('lunge',0,1,.48,t=>pig.position.lerpVectors(from,close,t));
    sound.play('jumpscare',{gain:2.2,length:3.1,scare:true});
    sound.play('scream',{gain:3.35,rate:.82,length:1.45,scare:true});
    sound.play('sting',{gain:3.05,rate:.91,length:1.9,scare:true});
    sound.play('shutter',{gain:1.78,rate:.69,length:1.37,scare:true});
    camKick=1.5;
    at(.64,()=>fade(true,.17));
    at(3.35,wakeUp);
  }
  function blink(delay,close,open){
    at(delay,()=>fade(true,close));
    at(delay+close+.12,()=>fade(false,open));
  }
  function wakeUp(){
    morning=true;scaring=false;mode='wake';phase='delivery';quiet=false;
    scareLight.intensity=0;pig.visible=false;poster.visible=true;
    music=.49;sound.cue('dolltown');
    hide(...batch.boxes);$('hud').hidden=true;
    const standing=lot.clone().add(vec(.12,eye-floor,.26));
    const down=vec(standing.x-.38,floor+.27,standing.z+.42);
    camera.position.copy(down);
    camera.lookAt(vec(32.2,21.12,-8.4));camera.rotateZ(1.15);
    const lying=camera.quaternion.clone();
    camera.position.copy(standing);camera.lookAt(posterPlace);
    const upright=camera.quaternion.clone();
    camera.position.copy(down);camera.quaternion.copy(lying);
    fade(false,.76);
    for(const start of [1.02,2.26,3.52])blink(start,.36,.53);
    at(4.70,()=>{
      move('stand',0,1,2.02,t=>{
        camera.position.lerpVectors(down,standing,t);camera.quaternion.slerpQuaternions(lying,upright,t);
      });
      at(2.06,()=>{
        euler.setFromQuaternion(camera.quaternion);mode='walk';$('hud').hidden=false;
      });
    });
  }

  action('',null,'',jump,{observe:()=>lotDropAt>0&&time-lotDropAt>1.50&&looking(pig.position.clone().add(vec(0,1.3,0)),1.10,7),fallback:6.8});
  action('Read the poster on the fence.',posterPlace,'Read missing poster',()=>paper('Missing persons poster',[],'poster'),{radius:.88});
  action('Drive back to tell the boss.',truckUse,'Get in',()=>{beginDrive(7);sound.play('ignition',{gain:.64});},{radius:.91});
  action('Return to West End Pizza.',null,'Park at the shop',()=>{
    phase='shopReturn';mode='walk';driving=false;speed=0;doors(true);
    boss.position.set(-23.88,floor,-18.58);boss.rotation.y=0;boss.visible=true;
    papers.newspaper.visible=true;papers.ticket.position.z-=.36;
    placeAt(vec(-13.45,eye,-18.69),leave);sound.play('slam',{gain:.51});lock();
  },{vehicle:true,ready:()=>leftToGo()<.54&&speed<.72});
  const bossMark=vec(-23.22,21.95,-18.58);
  action('Talk to the boss.',bossMark,'Talk',()=>{
    dialogue([
      ['Boss','Where have you been? I’ve been trying to reach you.'],
      ['You','I was at the last address. Something happened.'],
      ['Boss','The fenced lot?'],
      ['You','Yeah. Why?'],
      ['Boss','They found the children there this morning. Their remains.',revealSound],
      ['You','…What children?'],
      ['Boss','Six kids who went missing years ago. It’s in the paper.'],
      ['You','I woke up there.'],
      ['Boss','You woke up there?'],
      ['You','On the ground. Someone came at me wearing a mask. Then nothing.'],
      ['Boss','Are you hurt? Look at me.'],
      ['You','I don’t know. I just wanted to get back here.'],
      ['Boss','Take a minute. The paper’s on the counter.'],
    ],()=>{mode='walk';});
  },{radius:.77});
  action('Read the newspaper.',here(papers.newspaper),'Read newspaper',()=>{
    paper('The West End Ledger',[],'news');
  },{radius:.56});
  action('Look at the receipt again.',here(papers.ticket).add(vec(0,0,-.36)),'Turn over receipt',()=>{
    papers.ticket.material.map.image=papers.reverse;
    papers.ticket.material.map.needsUpdate=true;
    paper('Reverse of order receipt',[],'reverse');
  },{radius:.65});
  action('Tell the boss about the receipt.',bossMark,'Talk',()=>{
    dialogue([
      ['You','Look at this. On the back. They wanted me to eat the last pizza there.'],
      ['Boss','Did you?'],
      ['You','No. I didn’t even see the note until now.'],
      ['You','Who placed this order? Did you get a name?'],
      ['Boss','Just a number. I tried it while you were out. Nobody answered.'],
      ['You','I need to know what happened at that place.'],
      ['Boss','I know someone who covered the disappearances. Martin Hale.'],
      ['Boss','He lives at 17 North Row. Let me call him.'],
      ['You','Do you think whoever did it is still here?'],
      ['Boss','I don’t know. Please keep your phone with you. Come straight back afterward.'],
      ['Boss','Martin will meet you outside. Show him the receipt.'],
    ],()=>{mode='walk';});
  },{radius:.77});
  action('Get in the truck.',truckUse,'Get in',()=>{
    doors(false);beginDrive(8);sound.play('ignition',{gain:.64});
  },{radius:.90});
  action('Drive to 17 North Row.',null,'Park',()=>{
    phase='archive';driving=false;mode='walk';speed=0;
    archiveFolder.visible=true;reporter.visible=true;
    placeAt(exitPoint(),reporterMark);
    faceReporter();
    sound.play('slam',{gain:.51});lock();
  },{vehicle:true,ready:()=>leftToGo()<.54&&speed<.72});
  const clippings=[
    ['Six children missing','timeline',[
      ['You','North Row. West Avenue. These are my delivery addresses.'],
      ['Journalist','Those are the places the six children disappeared. Thirteen years ago.'],
      ['You','They told us it was a birthday surprise.'],
      ['Journalist','Look at the next cutting. What happened at South Row?'],
    ]],
    ['Owen escaped to South Row','escape',[
      ['You','Owen was the first child. North Row was where he disappeared.'],
      ['You','He got away, but they caught him again at South Row.'],
      ['You','That’s why the first box was there. At my third delivery.',revealSound],
      ['You','Someone moved it to match what happened to him.'],
      ['You','They were making me follow the same route.'],
      ['Journalist','You left it at North Row, then found it again?'],
      ['You','Yes. I thought someone from the party had brought it over.'],
      ['Journalist','There was no party in that house. It’s been empty for months.'],
    ]],
    ['The search at the service lot','ritual',[
      ['You','There were six boxes waiting at the lot. All the ones I’d delivered.'],
      ['Journalist','That’s where he took the children.'],
      ['Journalist','The search team found these pages there in 1998. A source gave me copies when I covered the case.'],
      ['Journalist','Read them. Then look at what’s written on your receipt.'],
    ]],
    ['Recovered page — six offerings','firstPage',[
      ['You','“What was taken must travel once more.” I don’t understand.'],
      ['Journalist','The six marks have the children’s names beside them.'],
      ['Journalist','He wanted food taken along their routes, then brought back to the lot.'],
      ['You','Like making it happen again?'],
      ['Journalist','That’s what it reads like. One portion for each child.'],
      ['You','The pizzas. All six of them.',revealSound],
      ['You','And Owen’s line goes back through South Row.'],
      ['Journalist','Yes. Even the escape is part of it.'],
      ['You','But I had seven boxes. Who was the last one for?'],
      ['Journalist','There’s another page.'],
    ]],
    ['Recovered page — the seventh person','secondPage',[
      ['You','“It does not bind the hand that carried it.” What does that mean?'],
      ['Journalist','The person carrying the food. The one who brings all six portions.'],
      ['You','Me?'],
      ['Journalist','Read the part about kindness. Payment. Thanks.'],
      ['You','The receipt called it a thank-you for working late.'],
      ['Journalist','Did you eat any of it?'],
      ['You','No. I left the box.'],
      ['Journalist','You’re certain?'],
      ['You','I didn’t open it. Why? What happens if I eat it?'],
      ['Journalist','He already had six dead children. He wanted a living person to complete the ritual.'],
      ['Journalist','They had to eat the last portion willingly, at the lot.'],
      ['You','…I was supposed to be the seventh sacrifice.',revealSound],
      ['You','The order. The tip. It was all to get me there.'],
      ['Journalist','And to make you eat the last pizza.'],
      ['You','But I left it.'],
      ['Journalist','Yes. The last sentence says leaving it there doesn’t bind you.'],
      ['Journalist','You didn’t do the one thing he needed you to do.'],
      ['You','He called me before I left the shop.'],
      ['You','He said, “Thanks for ending what I started.”'],
      ['Journalist','Before you even made the deliveries?'],
      ['You','I thought he was drunk. I just hung up and went back to work.'],
      ['You','If I’d seen that note… I was hungry.'],
      ['Journalist','You didn’t eat it. Stay with that. You’re here.'],
    ]],
    ['The case remains unsolved','unsolved',[
      ['You','Tell me they caught him.'],
      ['Journalist','I covered this case for three years. They never charged anyone.'],
      ['You','So he could still be here.'],
      ['Journalist','Yes.'],
      ['You','Whoever ordered these knew about Owen. They knew all of it.'],
      ['Journalist','We need to take your receipt to the police. And that phone number.'],
      ['You','He called me at work.'],
      ['You','He knows where to find me.',revealSound],
    ]],
  ];
  function revealSound(){sound.stop('voice');sound.play('reveal',{gain:.72,tag:'reveal'});}
  function archivePage(index){
    const [title,key,conversation]=clippings[index];
    paper(title,[],key,()=>{
      placeAt(camera.position,reporterMark);
      dialogue(conversation,()=>index+1===clippings.length?finishEnding():archivePage(index+1));
      lock();
    });
  }
  function faceReporter(){
    reporter.rotation.y=Math.atan2(reporter.position.z-camera.position.z,camera.position.x-reporter.position.x);
  }
  action('Talk to the journalist outside 17 North Row.',reporterMark,'Talk',()=>{
    faceReporter();
    dialogue([
      ['Journalist','Your boss called. He said you were at the lot last night.'],
      ['You','Someone was there. I woke up on the ground this morning.'],
      ['Journalist','Did you see their face?'],
      ['You','They had a mask on. That’s all I remember.'],
      ['Journalist','Are you hurt?'],
      ['You','I don’t think so. I just want to know what happened.'],
      ['Journalist','Your boss mentioned an order. Do you still have the receipt?'],
      ['You','Here. Seven pizzas. Seven addresses.'],
      ['Journalist','…I know these places. Let me show you something.'],
    ],()=>archivePage(0));
  },{radius:.85});
  let finalStarted=0, endingScene, endingCamera, endingFigure;
  const finalSounds=['jumpscare','scream','sting','shutter'];
  function finishEnding(){
    mode='cut';keys.clear();subtitleClear();show(null);$('read').hidden=true;$('hud').hidden=true;
    music=0;creepy=false;quiet=true;events.length=0;tweens.clear();sound.cue(null);
    fade(true,1.18);
    at(1.35,()=>{
      endingScene=new T.Scene();endingScene.background=new T.Color(0x000000);
      endingCamera=new T.PerspectiveCamera(52,camera.aspect,.025,20);
      endingCamera.position.set(0,0,3);
      endingFigure=new T.Group();
      const criminal=pig.clone(true);
      criminal.visible=true;criminal.position.set(0,-1.5,0);criminal.rotation.set(0,-Math.PI/2,0);
      endingFigure.add(criminal);endingScene.add(endingFigure);
      endingScene.add(new T.HemisphereLight(0xc9d5db,0x241414,1.3));
      const light=new T.PointLight(0xffc4aa,18,9,2);
      light.position.set(-.45,.35,1.6);endingScene.add(light);
      mode='finalScare';finalStarted=performance.now();fade(false,0);
      sound.frame({quiet:true,dry:true});
      sound.play('jumpscare',{gain:2.2,length:1.5,scare:true,tag:'final-jumpscare'});
      sound.play('scream',{gain:3.35,rate:.82,length:1.5,scare:true,tag:'final-scream'});
      sound.play('sting',{gain:3.05,rate:.91,length:1.5,scare:true,tag:'final-sting'});
      sound.play('shutter',{gain:1.78,rate:.69,length:1.5,scare:true,tag:'final-shutter'});
    });
  }
  function finishScare(now){
    for(const key of finalSounds)sound.stop('final-'+key);
    mode='endTitle';finalStarted=now;fade(true,0);
    show('end');release();
  }
  function returnHome(){
    sessionStorage.setItem('orderSevenHome','1');
    location.reload();
  }

  function placeAt(position,target){
    camera.position.copy(position);camera.lookAt(target);
    euler.setFromQuaternion(camera.quaternion);
  }
  function release(){
    captured=false;$('recapture').hidden=true;
    if(document.pointerLockElement)document.exitPointerLock();
  }
  function lock(){
    if(qa){captured=true;return;}
    if(document.pointerLockElement===canvas){captured=true;$('recapture').hidden=true;return;}
    clickBeforeLock=performance.now();
    const failed=()=>{if(['walk','drive','dialogue'].includes(mode))$('recapture').hidden=false;};
    try{
      if(!canvas.requestPointerLock)return failed();
      const pending=canvas.requestPointerLock();
      pending?.catch(failed);
    }catch{failed();}
  }
  function ensureWalkFocus(){
    if(captured){$('recapture').hidden=true;return;}
    if(performance.now()-clickBeforeLock>560)$('recapture').hidden=false;
  }
  function leftToGo(){return Math.max(0,pathLength-distance);}
  function beginDrive(nextLeg){
    keys.clear();
    leg=nextLeg;path=routes[leg];pathLength=path.getLength();
    driving=true;mode='drive';phase='road';speed=0;distance=0;
    marker.position.copy(path.getPointAt(1)).y=floor+.024;
    marker.visible=true;
    const tangent=path.getTangentAt(0);
    const point=path.getPointAt(0);
    truck.position.copy(point);truck.rotation.y=Math.atan2(-tangent.x,-tangent.z);
    camera.position.copy(point).addScaledVector(tangent,-5.2).y+=4.8;
    camera.lookAt(point.clone().addScaledVector(tangent,5));
  }
  let nextLine=null;
  function dialogue(lines,onDone){
    mode='dialogue';keys.clear();captionUntil=0;
    let index=0, advanceAt=0;
    const present=()=>{
      if(index===lines.length){
        nextLine=null;subtitleClear();onDone();return;
      }
      const [speaker,sentence,cue]=lines[index++];
      advanceAt=time+(sentence==='…'?1.8:.35);
      typeText($('subtitle'),speaker?speaker+': '+sentence:sentence,cue);
    };
    nextLine=()=>{if(time<advanceAt||sound.isPlaying('reveal'))return;if(typed)revealText(true);else present();};present();
  }
  function pause(){
    if(!['walk','drive','intro','dialogue','transition','wake'].includes(mode))return;
    pausedFrom=mode;mode='paused';keys.clear();release();
    $('hud').hidden=true;$('introText').hidden=true;
    show('pause');sound.pause(true);$('resume').focus();
  }
  function resume(){
    mode=pausedFrom;show(null);$('hud').hidden=false;
    if(mode==='intro')$('introText').hidden=false;
    sound.pause(false);
    if(['walk','drive','dialogue','transition','wake'].includes(mode))lock();
  }
  function begin(){
    if(mode!=='menu'||$('start').disabled)return;
    sound.start();sound.cue('dolltown');music=.54;
    mode='intro';phase='shop';show(null);$('hud').hidden=false;
    placeAt(vec(-18.71,eye,-18.47),boss.position.clone().add(vec(0,1.54,0)));
    boss.visible=true;step=-1;
    fade(true,0);$('introText').hidden=false;
    lock();
    const sentences=[
      'Another night shift.',
      'I cook the pizzas and make the deliveries at West End Pizza.',
      'Once the last order is out, I can lock up and go home.',
      'Tonight, the boss is still waiting by the door.',
    ];
    for(let i=0;i<sentences.length;i++)at(i*3.3,()=>{
      const intro=$('introText');
      intro.innerHTML='<p>'+sentences[i].replace('West End Pizza.','<span class="intro-pizzeria">West End Pizza.</span>')+'</p>';intro.classList.remove('reveal');
      void intro.offsetWidth;intro.classList.add('reveal');
    });
    at(13.3,()=>{$('introText').hidden=true;mode='transition';fade(false,.58);});
    blink(14.05,.31,.66);
    blink(15.30,.34,.83);
    at(16.70,()=>dialogue([
      ['Boss','Got a weird one for you. Seven large pizzas, seven addresses. Same customer.'],
      ['You','Seven different addresses?'],
      ['Boss','Birthday surprise, apparently. Some guy’s sending pizzas to his friends.'],
      ['You','At this hour?'],
      ['Boss','Already paid for. There’s a hundred-dollar tip on it, too.'],
      ['You','Seriously?'],
      ['Boss','Yeah. Just follow the delivery order. I’m heading home. Lock up when you’re back.'],
    ],()=>{
      mode='transition';doors(true);spatial('chime',leave,.55);
      at(.32,()=>{move('bossExit',boss.position.x,-15.05,.61,x=>boss.position.x=x);});
      at(.98,()=>{boss.visible=false;doors(false);});
      at(1.48,()=>{mode='walk';next();});
    }));
  }
  function typeText(element,text,onComplete=null){
    const label=text.match(/^[^:]+: /)?.[0]||'';
    const speaker=label.slice(0,-2);
    const name=document.createElement('span');
    name.className=speaker==='You'?'player-name':'speaker-name';
    name.textContent=label;
    const body=document.createTextNode('');
    element.replaceChildren(name,body);
    typed={element,body,text,start:time,label:label.length,speaker,lastBlip:-1,onComplete};
  }
  function revealText(all=false){
    if(!typed)return;
    const current=typed;
    const {body,text,start,label,speaker}=current;
    const count=all?text.length:Math.min(text.length,label+Math.floor((time-start)*25));
    body.textContent=text.slice(label,count);
    if(!all&&count>label&&count-current.lastBlip>=3&&/[^\s.,!?…]/.test(text[count-1])){
      sound.blip(speaker);current.lastBlip=count;
    }
    if(count===text.length){
      typed=null;
      current.onComplete?.();
    }
  }
  function subtitleClear(){typed=null;$('subtitle').textContent='';captionUntil=0;}
  function headline(){
    const s=running();
    $('diary').hidden=mode!=='walk'||!s?.text?.trim();
    $('keys').textContent=mode==='drive'?'Press W to move':'';
    $('cross').hidden=mode!=='walk';
    $('nav').hidden=mode!=='drive';
    if(!s||mode!=='walk')$('prompt').textContent='';
    if(!s)return;
    if(mode==='drive'){
      $('prompt').textContent='';
      $('meters').textContent=leftToGo()<.54?'At destination':Math.ceil(leftToGo())+' m';
      $('destination').textContent=leg===7?'West End Pizza':leg===8?journalist.name:(leg+1)+'/7   '+locations[leg].name;
      const d=path.getPointAt(Math.min(1,(distance+12)/pathLength)).sub(truck.position);
      const azimuth=Math.atan2(-d.x,-d.z)-truck.rotation.y;
      $('arrow').style.transform='rotate('+(-azimuth)+'rad)';
      return;
    }
    if(mode!=='walk')return;
    currentAim=null;
    if(s.mark){
      const mark=typeof s.mark==='function'?s.mark():s.mark;
      const allowed=(phase!=='shop'&&phase!=='shopReturn')||clearSight(mark);
      if(allowed&&looking(mark,s.radius??.46,2.42)){
        currentAim=s;
        const ready=!s.ready||s.ready();
        $('prompt').textContent=ready?'E  '+s.verb:s.wait;
        return;
      }
    }
    $('prompt').textContent='';
  }
  function clearSight(mark){
    const a=camera.position,b=mark;
    if((a.x< -25.35)===(b.x< -25.35))return true;
    const z=T.MathUtils.lerp(a.z,b.z,(-25.35-a.x)/(b.x-a.x));
    return z> -18.82;
  }
  function looking(mark,radius,range=25){
    const delta=vec(mark.x,mark.y,mark.z).sub(camera.position);
    const d=delta.length(), ahead=delta.dot(forward);
    return d<range&&ahead>.13&&Math.sqrt(Math.max(0,d*d-ahead*ahead))<radius;
  }
  function walkable(x,z){
    if(phase==='archive')return Math.hypot(x-archivePlace.x,z-archivePlace.z)<6.5&&z>archivePlace.z-.55;
    if(phase==='delivery'){
      const stop=locations[leg], {pos,wall,center}=stop;
      const rel=vec(x-truck.position.x,0,z-truck.position.z).applyAxisAngle(up,-truck.rotation.y);
      if(Math.abs(rel.x)<1.09&&rel.z>-2.30&&rel.z<2.60)return false;
      if(leg===6)return x>center.x-4.2&&x<32.95&&z>-13.9&&z<-3.8;
      const vx=x-pos.x,vz=z-pos.z;
      return Math.hypot(vx,vz)<7.3&&vx*wall[0]+vz*wall[1]<.47;
    }
    const inside=x< -16.11;
    if(!inside){
      if(phase==='shop'&&!doorOpen)return false;
      const within=z> -22.9 && z< -15.9&&x< -5.9;
      const vehicle=vec(x-truck.position.x,0,z-truck.position.z).applyAxisAngle(up,-truck.rotation.y);
      if(Math.abs(vehicle.x)<1.1&&Math.abs(vehicle.z)<2.53)return false;
      if(x< -15.82&&(z< -19.33||z> -17.80))return false;
      if(camera.position.x< -16.12&&(z< -19.33||z> -17.80))return false;
      return within;
    }
    if(camera.position.x>=-16.11&&(!doorOpen||z< -19.33||z> -17.80))return false;
    return canWalk(x,z,true);
  }
  function moveWalk(dt){
    const k=(a,b)=>Number(keys.has(a)||keys.has(b));
    vector.set(k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),0,k('KeyS','ArrowDown')-k('KeyW','ArrowUp'));
    if(vector.lengthSq()>1)vector.normalize();
    vector.applyAxisAngle(up,euler.y).multiplyScalar((keys.has('ShiftLeft')?3.02:1.97)*dt);
    const pos=camera.position,x=pos.x,z=pos.z;
    if(walkable(x+vector.x,z))pos.x+=vector.x;
    if(walkable(pos.x,z+vector.z))pos.z+=vector.z;
    const moved=Math.hypot(pos.x-x,pos.z-z);
    walked+=moved;foot+=moved*10;
    if(walked>(keys.has('ShiftLeft')?.71:.59)){
      walked=0;
      const out=phase==='delivery'||pos.x> -15.95;
      if(!out||morning)sound.footstep();
      else if(phase!=='delivery'||leg!==6)sound.play('splash',{gain:.20,offset:.42+Math.random()*1.65,length:.25,rate:.89+Math.random()*.2,filter:4200});
    }
    pos.y=T.MathUtils.lerp(pos.y,eye+(moved>.0001?.026*Math.sin(foot):0),Math.min(1,dt*9));
    camera.quaternion.setFromEuler(euler);
    if(camKick>.001){
      camera.rotateX(Math.sin(time*57)*camKick*.065);
      camera.rotateZ(Math.sin(time*43)*camKick*.10);
    }
  }
  function moveTruck(dt){
    const go=keys.has('KeyW');
    const end=leftToGo();
    const max=Math.min(8.2,Math.sqrt(2*5*Math.max(0,end-.035)));
    speed=Math.max(0,Math.min(max,speed+dt*(go?3.4:-5.5)));
    const traveled=Math.min(end,speed*dt);
    distance+=traveled;
    const t=distance/pathLength;
    const at=path.getPointAt(t), dir=path.getTangentAt(t).normalize();
    const ahead=path.getTangentAt(Math.min(1,(distance+3)/pathLength));
    const turn=Math.atan2(dir.z*ahead.x-dir.x*ahead.z,dir.dot(ahead));
    truck.position.copy(at);truck.rotation.y=Math.atan2(-dir.x,-dir.z);
    axle+=traveled/.36;rollWheels(axle,T.MathUtils.clamp(turn,-.44,.44));
    const behind=at.clone().addScaledVector(dir,-5.75);
    behind.y+=5.25;
    camera.position.lerp(behind,Math.min(1,dt*5.5));
    at.addScaledVector(dir,4.5);at.y+=.79;
    camera.lookAt(at);
  }

  const openingKeys=e=>{
    if(mode==='drive'){if(e.code==='KeyW'&&captured){e.preventDefault();keys.add(e.code);}if(e.code!=='Escape')return;}
    if(e.code==='Enter'&&e.target.tagName!=='BUTTON'&&mode==='menu'&&!$('menu').hidden){begin();return;}
    if(!e.repeat&&mode==='dialogue'&&['Enter','Space'].includes(e.code)){e.preventDefault();nextLine?.();return;}
    if(e.code==='Escape'&&mode==='paper'){closePaper();return;}
    if(e.code==='Escape'){if(!$('settings').hidden){show(settingsFrom);return;}if(mode==='paused')resume();else pause();return;}
    if(mode==='walk'||mode==='paper'){
      if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','KeyE'].includes(e.code))e.preventDefault();
      if(mode==='walk'&&captured)keys.add(e.code);
      if(e.code==='KeyE'&&!e.repeat)use();
    }
  };
  addEventListener('keydown',openingKeys);addEventListener('keyup',e=>keys.delete(e.code));
  const canvas=world.renderer.domElement;
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    if(mode==='dialogue'){if(!captured)lock();else nextLine?.();return;}
    if(mode==='drive'){if(!captured)lock();return;}
    if(mode!=='walk')return;
    if(captured)use();else lock();
  });
  $('recapture').onclick=()=>{sound.start();lock();};
  document.addEventListener('pointerlockchange',()=>{
    captured=document.pointerLockElement===canvas;
    keys.clear();
    $('recapture').hidden=captured||!['walk','drive','dialogue'].includes(mode);
  });
  document.addEventListener('pointerlockerror',()=>{
    if(['walk','drive','dialogue'].includes(mode))$('recapture').hidden=false;
  });
  addEventListener('mousemove',e=>{
    if(mode!=='walk'||!captured)return;
    euler.y-=e.movementX*.0022*sensitivity;
    euler.x=T.MathUtils.clamp(euler.x-e.movementY*.0022*sensitivity,-1.48,1.48);
  });
  addEventListener('blur',()=>{
    keys.clear();
    if(['walk','drive','dialogue'].includes(mode)){
      release();$('recapture').hidden=false;
    }
  });
  $('start').disabled=false;$('start').textContent='Start';$('start').onclick=begin;
  const gate=$('beginGame');
  gate.textContent='Click to begin';gate.disabled=false;
  gate.onclick=()=>{
    if(mode!=='gate')return;
    sound.start();sound.cue('dolltown');music=.54;
    if(!document.fullscreenElement)document.documentElement.requestFullscreen?.()?.catch(()=>{});
    mode='menu';show('menu');gate.hidden=true;

    sound.play('thunder',{gain:.28,filter:4400,length:5});
  };
  const sensitivitySlider=$('sensitivity');
  function saveSensitivity(value){
    const percent=T.MathUtils.clamp(Number.isFinite(value)?value:100,25,200);
    sensitivity=percent/100;
    sensitivitySlider.value=percent;$('sensitivityValue').value=percent+'%';
    try{localStorage.setItem('pizzaSensitivity',String(percent));}catch{}
  }
  let savedSensitivity=100;
  try{savedSensitivity=Number(localStorage.getItem('pizzaSensitivity')||100);}catch{}
  saveSensitivity(savedSensitivity);
  sensitivitySlider.oninput=()=>saveSensitivity(Number(sensitivitySlider.value));
  const slider=$('volume');
  function saveVolume(value){
    const volume=Math.round(sound.setVolume(value/100)*100);
    slider.value=volume;$('volumeValue').value=volume+'%';
    try{localStorage.setItem('pizzaVolume',String(volume));}catch{}
  }
  let saved=100;
  try{saved=Number(localStorage.getItem('pizzaVolume')||100);}catch{}
  saveVolume(saved);
  slider.oninput=()=>saveVolume(Number(slider.value));
  function settings(from){
    settingsFrom=from;
    show('settings');slider.focus();
  }
  $('settingsMenu').onclick=()=>settings('menu');
  $('settingsPause').onclick=()=>settings('pause');
  $('back').onclick=()=>show(settingsFrom);
  $('resume').onclick=resume;
  $('restart').onclick=$('restartSettings').onclick=()=>location.reload();
  function loop(now){
    requestAnimationFrame(loop);
    const elapsed=Math.max(0,(now-last)/1000);
    const dt=Math.min(.08,elapsed);last=now;
    if(mode==='finalScare'){
      const progress=(now-finalStarted)/1500;
      if(progress>=1){finishScare(now);return;}
      endingFigure.scale.setScalar(1+6*progress*progress);
      endingCamera.aspect=camera.aspect;endingCamera.updateProjectionMatrix();
      world.renderer.render(endingScene,endingCamera);
      return;
    }
    if(mode==='endTitle'){
      if(now-finalStarted>=3000)returnHome();
      return;
    }
    if(mode==='paused')return;
    if(!sound.isPlaying('reveal'))time+=mode==='intro'||mode==='transition'||mode==='wake'?elapsed:Math.min(.25,elapsed);
    while(!sound.isPlaying('reveal')&&events.length&&events[0].when<=time)events.shift().run();
    for(const [key,v] of tweens){
      let t=Math.min(1,(time-v.at)/v.duration);const smooth=t*t*(3-2*t);
      v.apply(T.MathUtils.lerp(v.from,v.to,smooth));
      if(t===1)tweens.delete(key);
    }
    if(mode==='menu'||mode==='gate'){
      const drift=Math.sin(time*.13)*.46;
      camera.position.set(-6.7+drift,22.60,-14.15);
      camera.lookAt(-15.3,22.20,-20.12);
    }
    if(mode==='walk'&&!sound.isPlaying('reveal')){
      ensureWalkFocus();
      if(captured)moveWalk(dt);
    }
    if(mode==='drive'){
      ensureWalkFocus();moveTruck(dt);
      const drivingStep=running();
      if(drivingStep?.vehicle&&drivingStep.ready()){keys.clear();finish(drivingStep);}
    }
    camera.getWorldDirection(forward);
    const s=running();
    if(mode==='walk'&&phase==='delivery'&&leg===6&&!morning&&!lotSeen&&looking(lot,2.5,6)){
      lotSeen=true;
      sound.play('sting',{gain:.31,rate:.65,filter:1750,length:1.2});
      line('You: Those are the boxes I just delivered.',3.9);
    }
    if(!sound.isPlaying('reveal')&&mode==='walk'&&s?.observe&&(s.observe()||time-orderAt>=s.fallback))finish(s);
    if(ringing&&time>=nextRing&&!sound.isPlaying('ring')){
      nextRing=time+2.65;spatial('phone-ring',phone,.64,{tag:'ring'});
    }
    if(mixUntil>time)node(244).rotation.y=time*20;
    if(!sound.isPlaying('reveal')&&bakeReady&&!bakeChimed&&time>=bakeReady){bakeChimed=true;spatial('chime',oven,.71,{rate:1.49});}
    if(typed&&!sound.isPlaying('reveal'))revealText();
    if(captionUntil&&time>=captionUntil)subtitleClear();
    if(!sound.isPlaying('reveal')&&time>nextThunder&&!morning&&mode!=='gate'){
      nextThunder=time+34+Math.random()*22;flash=.29;
      at(.72,()=>sound.play('thunder',{gain:.44,filter:mode==='walk'&&camera.position.x< -16?2600:0,pan:.21}));
    }
    const outside=mode==='menu'||phase==='delivery'||phase==='road'||phase==='archive'||camera.position.x> -15.95;
    sound.frame({tension:music,outside,driving,parked:phase==='delivery'&&leg!==6&&!morning,speed,quiet,dry:morning,creepy,talking:mode==='dialogue'||sound.isPlaying('reveal')});
    headline();
    camKick*=Math.exp(-dt*4);
    flash=Math.max(0,flash-dt*1.5);darkness=Math.max(0,darkness-dt*.25);
    if(scaring&&camKick>.08){
      camera.quaternion.setFromEuler(euler);
      camera.rotateZ(.068*Math.sin(time*59)*camKick);
      camera.rotateX(.047*Math.sin(time*45)*camKick);
    }
    marker.visible=mode==='drive'&&leftToGo()<22;
    if(!fastQA)paint(time,{flash,loss:darkness,oven:ovenOn,fridge:fridgeOn,outdoor:outside,phone:ringing,morning:morning?1:0,dry:morning});

  }
  if(sessionStorage.getItem('orderSevenHome')==='1'){
    sessionStorage.removeItem('orderSevenHome');
    gate.hidden=true;mode='menu';show('menu');
    sound.start();sound.cue('dolltown');music=.54;
  }
  requestAnimationFrame(loop);
  if(qa)window.afterQA={
    ending:finishEnding,
    steps:()=>steps.map(s=>({text:s.text,mark:(typeof s.mark==='function'?s.mark():s.mark)?.toArray(),vehicle:!!s.vehicle,seconds:s.seconds})),
    get:()=>({step,mode,phase,time,leg,morning,scaring,position:camera.position.toArray(),truck:truck.position.toArray(),distance:leftToGo(),labels:batch.boxes.map(b=>b.userData.label.visible),music:sound.details(),reporterHeading:reporter.rotation.y,creepy,sensitivity,captured,carry:inHand.children.length,level:sound.meter()}),
    fast:v=>{fastQA=v;},aim:(pos,to)=>placeAt(vec(...pos),vec(...to)),skipClock:sec=>{time+=sec;},render:()=>paint(time,{oven:ovenOn,fridge:fridgeOn,outdoor:phase!=='shop',morning:morning?1:0,dry:morning}),
    permitPark:()=>{distance=pathLength;speed=0;moveTruck(0);},finishObserve:()=>{if(running()?.observe)finish(running());},
    can:(x,z)=>walkable(x,z),stepReady:()=>!!currentAim,
  };
}
boot().catch(e=>{console.error(e);$('beginGame').hidden=true;$('error').textContent='The game could not load. Open Start Game.command and try Chrome or Edge.';show('error');});
