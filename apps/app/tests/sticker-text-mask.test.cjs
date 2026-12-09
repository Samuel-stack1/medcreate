const assert=require('node:assert/strict');
require('../dist/sticker-text-mask.js');
const recolor=globalThis.StickerTextMask.recolor;
// White lettering, antialiasing, a white detail in an emoji, colored drawing,
// opaque background, transparent original and an image outside the text region.
const original=new Uint8ClampedArray([
  255,255,255,255, 244,244,244,90, 255,255,255,255, 190,90,30,255,
  255,255,255,0, 0,0,0,255, 255,255,255,255, 230,20,20,255
]);
const rect={x:0,y:0,w:.75,h:1},protect={x:.5,y:0,w:.25,h:1};
let out=new Uint8ClampedArray(original);
assert.equal(recolor(out,4,2,[],[],'#ffffff','#3b0a10'),0);
assert.deepEqual(out,original,'No selection: image-only stickers stay original');
assert.equal(recolor(out,4,2,[rect],[protect],'#ffffff','#3b0a10'),2);
assert.deepEqual([...out.slice(0,8)],[59,10,16,255,59,10,16,90]);
for(const pixel of [2,3,4,5,6,7])assert.deepEqual(out.slice(pixel*4,pixel*4+4),original.slice(pixel*4,pixel*4+4),'Unselected and protected pixels stay identical');
out=new Uint8ClampedArray(original);
assert.equal(recolor(out,4,2,[{x:NaN,y:0,w:1,h:1}],[],'#ffffff','#ff0000'),0);
assert.equal(recolor(out,4,2,[rect],[],'invalid','#ff0000'),0);
assert.deepEqual(out,original);
console.log('PASS: selected lettering only; emoji colors, protected white details, untouched images and alpha preserved.');
