'use strict';
const dialog=document.querySelector('#media-dialog');
const content=document.querySelector('#media-content');
const title=document.querySelector('#media-title');
const controls=document.querySelector('#image-controls');
const shots=[...document.querySelectorAll('.gallery-shot')];
let activeImage=-1,returnFocus;
function openViewer(){returnFocus=document.activeElement;dialog.showModal();}
function closeViewer(){dialog.close();}
document.querySelector('#close-dialog').addEventListener('click',closeViewer);
dialog.addEventListener('close',()=>{content.replaceChildren();activeImage=-1;returnFocus?.focus({preventScroll:true});});
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeViewer();}});
for(const trigger of document.querySelectorAll('[data-video]'))trigger.addEventListener('click',()=>{
 activeImage=-1;controls.hidden=true;title.textContent=trigger.dataset.title;
 const frame=document.createElement('iframe');
 const params=new URLSearchParams({autoplay:'1',rel:'0',playsinline:'1'});
 if(location.protocol!=='file:')params.set('origin',location.origin);
 frame.src=`https://www.youtube-nocookie.com/embed/${trigger.dataset.video}?${params}`;
 frame.title=trigger.dataset.title;frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
 const fallback=document.createElement('a');fallback.href=`https://www.youtube.com/watch?v=${trigger.dataset.video}`;fallback.textContent='Watch on YouTube ↗';fallback.target='_blank';fallback.rel='noopener';fallback.className='video-fallback';
 content.replaceChildren(frame,fallback);openViewer();
});
function showImage(index){
 activeImage=(index+shots.length)%shots.length;
 const source=shots[activeImage].querySelector('img'),img=new Image();img.src=source.src;img.alt=source.alt;
 title.textContent=shots[activeImage].querySelector('i').textContent;content.replaceChildren(img);controls.hidden=false;
 document.querySelector('#image-count').textContent=`${String(activeImage+1).padStart(2,'0')} / ${String(shots.length).padStart(2,'0')}`;
}
shots.forEach((button,i)=>button.addEventListener('click',()=>{showImage(i);openViewer();}));
document.querySelector('#image-prev').addEventListener('click',()=>showImage(activeImage-1));
document.querySelector('#image-next').addEventListener('click',()=>showImage(activeImage+1));
dialog.addEventListener('keydown',event=>{if(activeImage>=0&&['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();showImage(activeImage+(event.key==='ArrowRight'?1:-1));}});
const hero=document.querySelector('.hero');
if(matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches){
 let scheduled=false,lastX=0,lastY=0;
 hero.addEventListener('pointermove',e=>{lastX=e.clientX;lastY=e.clientY;if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{const r=hero.getBoundingClientRect();hero.style.setProperty('--light-x',`${lastX-r.left}px`);hero.style.setProperty('--light-y',`${lastY-r.top}px`);scheduled=false;});},{passive:true});
}
