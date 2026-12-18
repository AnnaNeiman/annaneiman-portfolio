(function(){
/* One entry per rest. s = section (progress line), x = 1 when the swimlane has slid sideways. */
const steps=[
  {s:0,x:0,n:'Hero carousel'},
  {s:1,x:0,n:'Activate and Available to Watch'},
  {s:1,x:1,n:'Scrolls sideways for more apps'},
  {s:2,x:0,n:'Upgrade and Add'},
  {s:3,x:0,n:'New Season'}
];
const demo=document.getElementById('demo'),page=document.getElementById('page'),stage=document.getElementById('stage'),
      slide=document.getElementById('slide'),segs=[...document.querySelectorAll('#bar i')],
      num=document.getElementById('num'),name=document.getElementById('name'),ctl=document.getElementById('ctl');
const css=n=>parseFloat(getComputedStyle(document.getElementById('demo')).getPropertyValue(n));
const HOLD=css('--hold'),MOVE=css('--move'),STEP=HOLD+MOVE;
const q=new URLSearchParams(location.search);
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let i=0,timer=null,playing=false,ended=false;

const ICON={
  pause:'<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4.5" y="3" width="3.6" height="14" fill="currentColor"/><rect x="11.9" y="3" width="3.6" height="14" fill="currentColor"/></svg>',
  play:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 3l11 7-11 7z" fill="currentColor"/></svg>',
  replay:'<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16.2 10a6.2 6.2 0 1 1-2-4.6"/><path d="M16.4 2.8v3.6h-3.6"/></svg>',
  next:'<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5L13.5 10 7 16.5"/></svg>'
};
function setCtl(kind,label){ctl.innerHTML=ICON[kind];ctl.setAttribute('aria-label',label);ctl.title=label}

function show(n,instant){
  const prev=steps[i],st=steps[n];
  i=n;
  if(instant){page.classList.add('jump');slide.classList.add('jump')}
  page.style.transform='translateY(-'+(st.s*100)+'cqh)';
  slide.classList.toggle('shifted',st.s===1&&st.x===1);
  if(instant){page.offsetHeight;page.classList.remove('jump');slide.classList.remove('jump')}
  num.textContent=String(st.s+1).padStart(2,'0');name.textContent=st.n;
  /* Progress lines: a line fills across every rest inside its section. */
  const len=steps.filter(t=>t.s===st.s).length*STEP;
  segs.forEach((el,k)=>{
    if(k<st.s){el.className='done'}
    else if(k>st.s){el.className=''}
    else if(instant||prev.s!==st.s||!el.classList.contains('on')){
      el.className='';void el.offsetWidth;
      el.style.setProperty('--len',len+'ms');el.className=playing?'on':'done';
    }
  });
}
function schedule(){
  clearTimeout(timer);
  timer=setTimeout(function(){
    if(i<steps.length-1){show(i+1);schedule()}
    else{ /* last rest: fade to the top and stop */
      stage.classList.add('veil');
      setTimeout(function(){show(0,true);segs.forEach(function(s){s.className=''});stage.classList.remove('veil');
        playing=false;ended=true;demo.classList.add('paused');setCtl('replay','Replay')},550);
    }
  },STEP);
}
function play(){playing=true;ended=false;demo.classList.remove('paused');setCtl('pause','Pause');show(i,true);schedule()}
function pause(){playing=false;clearTimeout(timer);demo.classList.add('paused');setCtl('play','Play')}
ctl.addEventListener('click',function(){
  if(reduce&&!ended){ /* reduced motion: the button steps by hand */
    var n=(i+1)%steps.length;show(n,true);segs.forEach(function(el,k){el.className=k<=steps[n].s?'done':''});return}
  if(ended){i=0;play();return}
  playing?pause():play();
});

if(q.has('step')){playing=false;show(+q.get('step'),true);segs.forEach(function(el,k){el.className=k<=steps[i].s?'done':''});
  demo.classList.add('paused');setCtl('play','Play')}
else if(reduce){setCtl('next','Next');show(0,true);segs[0].className='done'}
else{setCtl('pause','Pause');show(0,true);setTimeout(function(){playing=true;show(0,true);schedule()},700)}
})();
