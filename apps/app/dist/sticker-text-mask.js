/* PNGs have no text layers: recolor only explicitly selected ink, never the whole art. */
(function(root){
  'use strict';
  const rgb=hex=>/^#[\da-f]{6}$/i.test(hex)?hex.slice(1).match(/../g).map(n=>parseInt(n,16)):null;
  const valid=r=>r&&[r.x,r.y,r.w,r.h].every(Number.isFinite)&&r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=1.000001&&r.y+r.h<=1.000001;
  const inside=(x,y,r)=>x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h;
  function recolor(pixels,width,height,regions,protectedRegions,source,target){
    const from=rgb(source),to=rgb(target),areas=regions.filter(valid),protectedAreas=protectedRegions.filter(valid);
    if(!from||!to||!areas.length)return 0;
    let changed=0;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=(y*width+x)*4,nx=(x+.5)/width,ny=(y+.5)/height;
      if(!pixels[i+3]||!areas.some(r=>inside(nx,ny,r))||protectedAreas.some(r=>inside(nx,ny,r)))continue;
      // Match the selected lettering color, retaining all other colors and alpha.
      if(Math.abs(from[0]-pixels[i])>40||Math.abs(from[1]-pixels[i+1])>40||Math.abs(from[2]-pixels[i+2])>40)continue;
      for(let c=0;c<3;c++)pixels[i+c]=to[c];
      changed++;
    }
    return changed;
  }
  root.StickerTextMask={recolor};
})(globalThis);
