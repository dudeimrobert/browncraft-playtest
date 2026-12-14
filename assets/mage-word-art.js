const shapes={
 In:'<path fill="#8fd5ee" d="M5 27h30v5H5z"/><path fill="#ba91e6" d="M12 10h5V3h6v7h5l-8 10z"/><path fill="none" d="M12 25q8-6 16 0"/>',
 Push:'<path fill="#f3b870" d="M3 19h8l6-7h6l2 5h7l2 5-3 5H15l-5-2H3z"/><path fill="none" d="m31 8 5-3m-2 10 5-1"/>',
 Out:'<path fill="#f2bd59" d="M5 27h30v5H5z"/><path fill="#ef91a2" d="m20 3 9 10h-6v8h-6v-8h-6z"/><path fill="none" d="m7 9-3 4m29-4 3 4"/>',
 Hold:'<path fill="#8ac5ef" d="M20 3 7 8v9q0 9 13 15 13-6 13-15V8z"/><path fill="#fbdf82" d="m20 9 2 5 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1z"/>',
 Squeeze:'<path fill="#b782df" d="M16 5h8l-1 7q8 5 8 12-3 7-11 7T9 24q0-7 8-12z"/><path fill="none" d="m2 15 5 4-5 4m36-8-5 4 5 4m-22 1q4 3 8 0"/>',
 Pack:'<path fill="#f1ae54" d="M6 11 20 4l14 7v15l-14 6-14-6z"/><path fill="#ffe1a5" d="m6 11 14 6 14-6-14-7z"/><path fill="none" d="M20 17v15m-6-25 14 7v6"/>',
 Pop:'<path fill="#ffc851" d="m20 2 4 9 9-5-3 10 8 3-9 4 3 9-9-5-4 7-3-8-10 4 4-9-8-4 11-3-3-9 8 6z"/><circle cx="20" cy="19" r="4" fill="#f47688"/>',
 Blow:'<path fill="#a3deef" d="M5 13h21q7 0 5-6-2-4-6-1m-20 13h28q7 0 5 6-2 4-6 1m-22-1h13q6 0 4 5-2 3-5 1" fill="none" stroke="#247a99" stroke-width="3.5"/><path fill="none" stroke="#81d7e9" d="M5 13h21M5 19h28m-23 6h13"/>',
 Snap:'<path fill="#f4cb58" d="M21 2 8 20h12l-3 12 15-18H21l4-12z"/><path fill="none" d="m6 6 4 3m24 12 4 2"/>',
 Pull:'<path fill="none" stroke="#8c65bf" stroke-width="5" d="M25 8h4a7 7 0 0 1 0 14h-7m-2-8h-7a7 7 0 0 0 0 14h4m-2-6 11-8"/><path fill="none" d="M4 6 7 4m26 26 3-2"/>',
 Stick:'<path fill="#84c663" d="M20 4c4 8 14 11 14 19q-2 8-14 8T6 23c0-8 10-11 14-19z"/><path fill="none" stroke="#f3f7b6" d="M13 22q0-5 4-8"/><circle cx="22" cy="23" r=".7"/><circle cx="27" cy="23" r=".7"/>',
 Back:'<path fill="#ef8eb7" d="M15 4 4 14l11 10v-6h10q4 1 4 5t-5 5h-6v4h8q11-1 11-10 0-11-12-11H15z"/>',
};
export function wordArt(word){return '<svg viewBox="0 0 40 35" focusable="false" aria-hidden="true"><g fill="none" stroke="#44375b" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'+shapes[word]+'</g></svg>';}
