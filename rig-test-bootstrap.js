const status=document.querySelector('#viewportStats');
function fail(error){status.dataset.error='true';status.textContent='Rig test could not start: '+(error?.message||String(error))+'\nOpen this page through the game server (http://localhost…), then reload. If it still fails, send this message.';}
window.addEventListener('error',e=>fail(e.error||e.message));window.addEventListener('unhandledrejection',e=>fail(e.reason));
if(location.protocol==='file:')fail(new Error('This page was opened directly as a file. Run python3 launch_rig_test.py from the extracted game folder.'));
else import('./rig-test.js?v=2.11.0').catch(fail);
