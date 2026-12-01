import assert from 'node:assert/strict';
const instances=[];globalThis.Audio=class{constructor(){instances.push(this);}play(){this.onplay?.();return Promise.resolve();}pause(){this.paused=true;}};
const {speakText,stopSpeech}=await import('../dist/narrator.js');
let firstEnd=0,secondEnd=0;const first=speakText('First',{onEnd:()=>firstEnd++});const old=instances.at(-1),stale=old.onended;const second=speakText('Second',{onEnd:()=>secondEnd++});const current=instances.at(-1);
assert(old.paused);assert.equal(old.onended,null);stale();assert.equal(firstEnd,0);assert(!current.paused);current.onended();await Promise.all([first,second]);assert.equal(secondEnd,1);assert(current.paused);
const third=speakText('Third');stopSpeech();await third;assert(instances.at(-1).paused);console.log('PASS: cancellation detaches prior audio, stale callbacks cannot interrupt a newer line, completion and stop settle cleanly.');
