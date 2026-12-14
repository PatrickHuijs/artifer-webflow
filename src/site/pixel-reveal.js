/* PIXEL REVEAL 1.2.0: Card / Portrait. Hook: canvas [data-pixel-reveal] in the card's image. Pixels (colour = canvas CSS color) appear bottom-first, vanish again.
   Active slide: in the team slider (.team_viewport) the card at the left of the row (the one covering a line at 15% of the slider width;
   on mobile that is the visible slide) keeps its pixels; hovering it in and out doesn't change that. Other cards show the pixels on mouse hover only.
   Cards added later by the slider (clones) are picked up by a MutationObserver. */
(function(){
var R=matchMedia('(prefers-reduced-motion: reduce)').matches;
function rnd(s){return function(){s=s*16807%2147483647;return(s-1)/2147483646}}
function setup(c){
var w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio||1,2),P=Math.max(6,Math.round(w/26)),S=Math.max(3,Math.round(P*.42)),r=rnd(7),px=[];
c.width=w*d;c.height=h*d;
for(var y=Math.round(P*.3);y<h;y+=P)for(var x=Math.round(P*.3);x<w;x+=P){var t=y/h,u=Math.max(0,(t-.3)/.7),q=r()<.12?P/2:0;if(r()<.006+.5*Math.pow(u,1.8))px.push([x+q,y,r()*.7+(1-t)*.3])}
px.sort(function(a,b){return a[2]-b[2]});
c._p={px:px,S:S,d:d,w:w,v:c._p?c._p.v:0,g:0,col:getComputedStyle(c).color};
}
function draw(c){var o=c._p,x=c.getContext('2d'),n=Math.round(o.px.length*o.v);x.setTransform(o.d,0,0,o.d,0,0);x.clearRect(0,0,c.width,c.height);x.fillStyle=o.col;for(var i=0;i<n;i++)x.fillRect(o.px[i][0],o.px[i][1],o.S,o.S)}
function run(c){var o=c._p;if(o.raf)return;var l=performance.now();o.raf=requestAnimationFrame(function f(now){var dt=(now-l)/1e3;l=now;o.v=R?o.g:o.g?Math.min(1,o.v+dt/.4):Math.max(0,o.v-dt/.3);draw(c);o.raf=o.v!==o.g?requestAnimationFrame(f):0})}
function sync(k){var c=k.querySelector('[data-pixel-reveal]');if(!c||!c.clientWidth)return;if(!c._p||c._p.w!==c.clientWidth)setup(c);c._p.g=k._act||k._hov?1:0;run(c)}
function go(e,on){var k=e.target.closest&&e.target.closest('.portrait-card_component');if(!k||e.relatedTarget&&k.contains(e.relatedTarget))return;k._hov=on;sync(k)}
document.addEventListener('mouseover',function(e){go(e,1)});
document.addEventListener('mouseout',function(e){go(e,0)});
function slider(){
var vp=document.querySelector('.team_viewport');if(!vp||!('IntersectionObserver' in window))return;
var io=new IntersectionObserver(function(es){es.forEach(function(e){e.target._act=e.isIntersecting;sync(e.target)})},{root:vp,rootMargin:'0px -84% 0px -15%'});
function scan(){vp.querySelectorAll('.portrait-card_component').forEach(function(k){io.observe(k)})}
scan();new MutationObserver(scan).observe(vp,{childList:true,subtree:true});
}
if(document.readyState==='complete')slider();else addEventListener('load',slider);
})();
