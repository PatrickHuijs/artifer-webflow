/* LINE SNAP: sets --line-snap on <html> to one device pixel (1px / devicePixelRatio), updated when the zoom or screen changes. Borders are drawn in whole device pixels; the Lines CSS (Global Custom Code > Components) rounds the corner and active-line offsets to the same grid, so corners and T's sit exactly on the 1px lines at any browser zoom */
(function(){
var h=document.documentElement,m=null;
function set(){h.style.setProperty('--line-snap',(1/(window.devicePixelRatio||1))+'px')}
function watch(){if(m)m.removeEventListener('change',on);m=matchMedia('(resolution: '+(window.devicePixelRatio||1)+'dppx)');m.addEventListener('change',on)}
function on(){set();watch()}
set();watch();
})();
