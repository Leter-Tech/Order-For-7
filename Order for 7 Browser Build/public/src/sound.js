const formats={dolltown:'.ogg',equip:'.mp3','tile-step':'.mp3','late-shift':'.mp3','final-approach':'.mp3',jumpscare:'.mp3',birthday:'.mp3',reveal:'.mp3','phone-ring':'.mp3','phone-cut':'.mp3'};
const clips=['chime','engine','ignition','rain','road','slam','splash','tile-step','thunder','paper','stamp','fold','plate','tray','mixer','switch','ding','scream','sting','breath','scrape','pulse','shutter','dolltown','equip','late-shift','final-approach','jumpscare','phone-ring','phone-cut','birthday','reveal'];
export function makeSound() {
  let context, master, scareBus, creepGain, musicGain, musicAnalyser, rainGain, rainEQ, roadGain, engine, engineGain;
  const tracks=new Map();
  let activeTrack=null;
  let prepared, volume=1, output, footstepCount=0;
  const buffers=new Map(), playing=new Map();
  function load() {
    if(prepared)return prepared;
    context=new AudioContext();
    master=context.createGain();
    const limiter=context.createDynamicsCompressor();
    limiter.threshold.value=-7;limiter.knee.value=5;limiter.ratio.value=8;
    limiter.attack.value=.003;limiter.release.value=.18;
    output=context.createGain();output.gain.value=volume;
    master.connect(limiter).connect(output).connect(context.destination);
    // Give the impact its own headroom so the ambient compressor doesn't bury it.
    scareBus=context.createGain();
    const peak=context.createDynamicsCompressor();
    peak.threshold.value=-4;peak.knee.value=0;peak.ratio.value=16;
    peak.attack.value=.003;peak.release.value=.15;
    scareBus.connect(peak).connect(output);
    prepared=Promise.all(Array.from({length:3},(_,worker)=>async()=>{
      for(let i=worker;i<clips.length;i+=3){
      const key=clips[i];
      try{
        const request=await fetch('assets/'+key+(formats[key]||'.wav'));
        if(!request.ok) throw Error(request.status);
        buffers.set(key,await context.decodeAudioData(await request.arrayBuffer()));
      } catch(err){console.warn('Audio unavailable',key,err);}
      }
    }).map(worker=>worker())).then(()=>{
      rainGain=context.createGain();rainGain.gain.value=0;
      rainEQ=context.createBiquadFilter();rainEQ.type='lowpass';rainEQ.frequency.value=950;
      rainGain.connect(rainEQ).connect(master);
      loop('rain',rainGain);
      creepGain=context.createGain();creepGain.gain.value=0;
      creepGain.connect(master);loop('pulse',creepGain);
      roadGain=context.createGain();roadGain.gain.value=0;roadGain.connect(master);
      loop('road',roadGain);
      engineGain=context.createGain();engineGain.gain.value=0;
      const engineEQ=context.createBiquadFilter();engineEQ.type='lowpass';engineEQ.frequency.value=1030;
      engineGain.connect(engineEQ).connect(master);
      engine=loop('engine',engineGain);
    });
    musicGain=context.createGain();musicGain.gain.value=.16;
    musicAnalyser=context.createAnalyser();musicAnalyser.fftSize=2048;
    musicGain.connect(musicAnalyser).connect(master);
    return prepared;
  }
  function loop(name,out) {
    const buffer=buffers.get(name);
    if(!buffer)return null;
    const s=context.createBufferSource();s.buffer=buffer;s.loop=true;s.connect(out);s.start();return s;
  }
  function start() {load();context.resume().catch(console.error);}
  function cue(name,offset=0){
    if(activeTrack===name)return;
    activeTrack=name;
    const now=context.currentTime;
    for(const [key,track] of tracks){
      track.gain.gain.setTargetAtTime(0,now,.18);
      try{track.source.stop(now+1.15);}catch{}
      tracks.delete(key);
    }
    const buffer=buffers.get(name);
    if(!buffer)return;
    const g=context.createGain();g.gain.value=0;g.connect(musicGain);
    const source=context.createBufferSource();source.buffer=buffer;source.loop=true;
    source.connect(g);source.start(now,Math.min(offset,buffer.duration-.2));
    g.gain.setTargetAtTime(1,now,.33);
    source.onended=()=>g.disconnect();
    tracks.set(name,{source,gain:g});
  }
  function meter(){
    const samples=new Float32Array(musicAnalyser.fftSize);
    musicAnalyser.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((v,n)=>v+n*n,0)/samples.length);
  }
  function stop(tag){
    if(!playing.has(tag))return;
    try{playing.get(tag).stop();}catch{}
    playing.delete(tag);
  }
  function play(key,{gain=.6,rate=1,pan=0,filter=0,offset=0,length,tag,scare=false}={}) {
    const buffer=buffers.get(key);
    if(!buffer||context.state==='closed')return;
    const src=context.createBufferSource();src.buffer=buffer;src.playbackRate.value=rate;
    const amp=context.createGain();amp.gain.value=gain;
    let output=src;
    if(filter){
      const eq=context.createBiquadFilter();eq.type=filter<0?'bandpass':'lowpass';eq.frequency.value=Math.abs(filter);
      eq.Q.value=filter<0?1.05:.7;src.connect(eq);output=eq;
    }
    const stereo=context.createStereoPanner();stereo.pan.value=Math.max(-1,Math.min(1,pan));
    output.connect(amp).connect(stereo).connect(scare?scareBus:master);
    if(tag){stop(tag);playing.set(tag,src);}
    src.onended=()=>{stereo.disconnect();if(playing.get(tag)===src)playing.delete(tag);};
    src.start(0,Math.min(offset,buffer.duration-.03),length??buffer.duration);
  }
  function frame({tension=0,outside=false,driving=false,parked=false,speed=0,quiet=false,dry=false,creepy=false,talking=false}={}) {
    if(!context||context.state!=='running')return;
    const at=context.currentTime;
    const set=(param,value,smooth=.20)=>param.setTargetAtTime(value,at,smooth);
    set(musicGain.gain,quiet?0:tension*.2*(talking?.18:1),quiet?.059:.32);
    if(!rainGain)return;
    set(creepGain.gain,creepy?.062*(talking?.18:1):0,.16);
    set(rainGain.gain,dry?0:quiet?.038:driving?.11:outside?.30:.16);
    set(rainEQ.frequency,outside&&!driving?12200:driving?2900:960);
    set(roadGain.gain,driving?Math.min(.33,speed*.067):0);
    set(engineGain.gain,driving?.28+Math.min(.16,speed*.025):parked?.19:0);
    if(engine)set(engine.playbackRate,.86+Math.min(.90,speed*.15),.23);
  }
  function pause(value){if(!context)return;if(value){context.suspend().catch(()=>{});}else start();}
  function setVolume(value){
    volume=Math.min(1,Math.max(.5,Number.isFinite(value)?value:1));
    if(output)output.gain.setTargetAtTime(volume,context.currentTime,.035);
    return volume;
  }
  const stepOffsets=[];
  function footstep(){
    const buffer=buffers.get('tile-step');
    if(!buffer)return;
    if(!stepOffsets.length){
      const samples=buffer.getChannelData(0), rate=buffer.sampleRate;
      let last=-1;
      for(let i=0;i<samples.length;i+=Math.round(rate*.008)){
        if(Math.abs(samples[i])>.04&&i/rate-last>.23){
          last=i/rate;stepOffsets.push(Math.max(0,last-.023));
        }
      }
      if(!stepOffsets.length)stepOffsets.push(0);
    }
    footstepCount++;
    const offset=stepOffsets[Math.floor(Math.random()*stepOffsets.length)];
    play('tile-step',{gain:.17,offset,length:.19,rate:.95+Math.random()*.10});
  }
  function blip(speaker){
    if(!context||context.state!=='running'||playing.has('reveal'))return;
    const pitches={You:205,Boss:132,Journalist:168,Customer:108};
    const pitch=pitches[speaker];
    if(!pitch)return;
    const key='voice-'+speaker;
    if(!buffers.has(key)){
      const buffer=context.createBuffer(1,Math.round(context.sampleRate*.045),context.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++){
        const t=i/context.sampleRate,phase=2*Math.PI*pitch*t;
        const envelope=Math.sin(Math.PI*i/data.length)**2;
        data[i]=envelope*(Math.sin(phase)+.3*Math.sin(phase*2)+.13*Math.sin(phase*3))*.35;
      }
      buffers.set(key,buffer);
    }
    play(key,{gain:.252,tag:'voice',filter:speaker==='Boss'?850:1400});
  }
  return {blip,isPlaying:tag=>playing.has(tag),load,start,cue,meter,details:()=>({state:context.state,activeTrack,volume,footstepCount,musicGain:musicGain.gain.value,revealPlaying:playing.has('reveal')}),stop,play,frame,pause,setVolume,footstep};
}
