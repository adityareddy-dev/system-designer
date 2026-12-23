// The home bench's paper, ink and sketch-pen language, shared by live and reference drawings.
import { hexStr, CATEGORY_IDS } from './theme.js';
import { parts } from '../assets/e08/manifest.js';
import { lutAt } from './geom.js';
import { routedLut } from './routing.js';

export const PAPER = Object.freeze({
  card: 0xfffcf4, paper: 0xfff4e0, ink: 0x141414, blue: 0x2d5bff, yellow: 0xffc93c,
  mint: 0x7fd9a8, tomato: 0xff5b3a, bad: 0xb3261e, down: 0xe2e5e9, hurt: 0xffe0d6,
  body: { textureSize: 250, x: -115, y: -59, width: 230, height: 118, radius: 8, stroke: 2.5, shadowX: 6, shadowY: 4 },
  bar: { x: -100, y: 1, width: 200, height: 16, stroke: 2 },
  // One smooth ink line. Links that only watch or control a part, and carry no requests, are drawn as short dashes.
  wire: { width: 2.5, screen: 2, dash: 6, gap: 6, radius: 16, port: 117, arrowLength: 10, arrowHalf: 5, drawMs: 340, pluckMs: 420, chevrons: 90 },
  type: { label: 'Space Grotesk, Arial, sans-serif', mono: 'Space Mono, monospace', weight: '700', captionSize: 14 },
  title: { x: -72, y: -38, size: 16, width: 174 },
  units: { size: 11, pad: 6, gap: 8, height: 22, right: 104 },
  status: { x: -100, y: 37, size: 11 },
  fit: { top: 125, bottom: 90 },
  spread: { x: 1, y: 1 },
  denseSpread: { x: 1.25, y: .85 },
  // stepX, stepY: how far apart neighbouring parts are drawn at full size, whatever spacing the design was saved with.
  // reading: the extra line a small card opens for its number while the day runs.
  // grow: how far a zoomed-out card may grow when its neighbours leave room; air: the wire that must stay visible between two.
  detail: { smallGraph: 10, fullZoom: .8125, namePx: 14, glyphPx: 16, minWidth: 80, height: 34, reading: 15, gap: 32, grow: 1.7, air: 76, airY: 34, stepX: 306, minX: 250, stepY: 152 },
  lift: { px: 13, k: 460, c: 26, drag: .8 },
  preview: { padX: 135, padY: 80, widthPad: 280, heightPad: 180, scale: .8 },
  icon: { x: -96, y: -38, size: 22 },
});
// Projection belongs to rendering: saved designs, placement and simulation retain their coordinates.
export function paperSpread(graph) {
  const dense=graph?.nodes?.length>PAPER.detail.smallGraph,spread={...(dense?PAPER.denseSpread:PAPER.spread)};
  // Neighbours keep a stretch of wire between them, so the requests on it can be seen. Parts saved on top of each
  // other still open up to a card's width, without pushing the rest of the drawing far away.
  const d=PAPER.detail,room=dx=>dense?d.minX:Math.min(d.stepX,Math.max(d.minX,132+1.1*dx)),stepY=dense?140:d.stepY;
  const nodes=graph?.nodes||[];
  for(let i=0;i<nodes.length;i++)for(const b of nodes.slice(i+1)){
    const a=nodes[i],dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y),needX=room(dx);
    if(dx*spread.x>=needX||dy*spread.y>=stepY)continue;
    if(dx&&(!dy||dx*spread.x/needX>=dy*spread.y/stepY))spread.x=needX/dx;
    else if(dy)spread.y=stepY/dy;
  }
  return spread;
}
export function paperPoint(x, y, inverse = false, spread = PAPER.spread) {
  return inverse ? { x: x / spread.x, y: y / spread.y }
    : { x: x * spread.x, y: y * spread.y };
}
export function paperGraph(graph) {
  if(!graph)return graph;
  const spread=paperSpread(graph);
  return { ...graph, nodes: graph.nodes.map(n => ({ ...n, ...paperPoint(n.x, n.y, false, spread) })) };
}
export const cardLook = look => look === 'e08' || look === 'paper';
export function paperPalette(base) {
  return { ...base, look: 'paper', ...Object.fromEntries(['card','paper','ink','blue','yellow','mint','tomato','bad'].map(k => [k,PAPER[k]])),
    canvas: PAPER.card, bg: PAPER.paper, surfaceSolid: PAPER.card, text: PAPER.ink,
    edgeIdle: PAPER.ink, edgeFlow: PAPER.ink };
}
export const paperBarColor = load => load > 1 ? PAPER.tomato : load >= .9 ? PAPER.yellow : PAPER.blue;
export function paperStatus(live, down, load) {
  return down ? 'down' : !live ? 'ready' : load > 1 ? 'overloaded' : 'healthy';
}
// Full category header, cream body and hard shadow use the approved mock's proportions.
// The live canvas draws the shadow itself, because it moves with the light; still pictures keep it in the card.
export function paperBodySvg(P, category, down = false, shadow = true) {
  const b=PAPER.body, ink=hexStr(P.ink), fill=hexStr(down ? PAPER.down : P.card), band=hexStr(down ? P.text3 : category==='balancer'?P.yellow:P.cat[category]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-125 -125 250 250"><defs><clipPath id="card"><rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="${b.radius}"/></clipPath></defs>${shadow?`<rect x="${b.x+b.shadowX}" y="${b.y+b.shadowY}" width="${b.width}" height="${b.height}" rx="${b.radius}" fill="${ink}"/>`:''}<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="${b.radius}" fill="${fill}"/><path d="M-115 -59H115V-17H-115Z" fill="${band}" clip-path="url(#card)"/><path d="M-115 -17H115" stroke="${ink}" stroke-width="${b.stroke}"/><rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="${b.radius}" fill="none" stroke="${ink}" stroke-width="${b.stroke}"/></svg>`;
}
async function raster(PIXI, svg, size, tight = false) {
  // Firefox can squeeze viewBox-only cards and glyphs into half the canvas width.
  svg=svg.replace('<svg ',`<svg width="${size}" height="${size}" `);
  const img=new Image();
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('Invalid paper SVG'));img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);});
  let canvas=document.createElement('canvas');canvas.width=canvas.height=size;canvas.getContext('2d').drawImage(img,0,0,size,size);
  if(tight){
    const data=canvas.getContext('2d').getImageData(0,0,size,size).data;
    let left=size,top=size,right=0,bottom=0;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(data[(y*size+x)*4+3]){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);}
    const side=Math.max(right-left,bottom-top),crop=document.createElement('canvas');crop.width=crop.height=side;
    crop.getContext('2d').drawImage(canvas,(left+right-side)/2,(top+bottom-side)/2,side,side,0,0,side,side);canvas=crop;
  }
  return new PIXI.Texture({source:new PIXI.CanvasSource({resource:canvas,autoGenerateMipmaps:true})});
}
const glyphSources=new Map();
export async function paperGlyph(type) {
  if(!glyphSources.has(type)) glyphSources.set(type,fetch(new URL(`assets/e08/glyphs/${type}.svg`,document.baseURI)).then(r=>{
    if(!r.ok)throw new Error('Could not load paper glyph: '+type);return r.text();
  }).catch(e=>{glyphSources.delete(type);throw e;}));
  return glyphSources.get(type);
}
export async function addPaperTextures(PIXI,kit) {
  const owned=[];
  const bake=async(svg,size,tight=false)=>{const t=await raster(PIXI,svg,size,tight);owned.push(t);return t;};
  try {
    const states=Object.fromEntries(await Promise.all([...CATEGORY_IDS,'balancer'].map(async cat=>[cat,await Promise.all([[false,false],[true,false],[false,true]].map(([d,shadow])=>bake(paperBodySvg(kit.P,cat,d,shadow),Math.round(200*kit.res))))])));
    const glyphs=new Map(await Promise.all(parts.map(async p=>[p.id,await bake((await paperGlyph(p.id)).replace('#f3eee0','#ffffff'),Math.round(96*kit.res),true)])));
    const icons=kit.icons,destroy=kit.destroy;
    kit.look='paper';kit.bodyFor=(cat,status=0,type='')=>states[type.endsWith('-lb')?'balancer':cat]?.[status===4?1:0]||states.compute[0];
    kit.miniFor=(cat,type='')=>states[type.endsWith('-lb')?'balancer':cat]?.[2]||states.compute[2];
    kit.bodyTex=Object.fromEntries(CATEGORY_IDS.map(cat=>[cat,states[cat][2]]));
    kit.icons={...icons,get:(id,color)=>id.startsWith('el.')?glyphs.get(id.slice(3)):icons.get(id,color)};
    kit.destroy=()=>{owned.forEach(t=>t.destroy(true));destroy();};
    return kit;
  } catch(e) {owned.forEach(t=>t.destroy(true));kit.destroy();throw e;}
}
function preparePaperUnits(v, P, k = 1) {
  const t=v.paperUnits,b=v.paperUnitsBg;
  t.visible=b.visible=v.units>1;
  b.clear();
  if(!t.visible)return 0;
  t.text=`×${v.units}`;t.anchor.set(1,.5);t.scale.set(k);t.style.fill=P.ink;
  return t.width/k+2*PAPER.units.pad;
}
function drawPaperUnits(v, P, right, y, width, k = 1) {
  if(!width)return;
  const u=PAPER.units;
  v.paperUnits.position.set((right-u.pad)*k,y*k);
  v.paperUnitsBg.roundRect((right-width)*k,(y-u.height/2)*k,width*k,u.height*k,4*k)
    .fill({color:P.card}).stroke({color:P.ink,width:1.5*k});
}
// The hard shadow is its own shape, so it can follow the light and open up while a part is held in the air.
function paperShadow(v,P,x,y,width,height,radius,reach) {
  v.shadowReach=reach;
  const key=`${x.toFixed(2)},${width.toFixed(2)},${height.toFixed(2)},${P.ink}`;
  if(v.shadowKey===key)return;
  v.shadowKey=key;v.paperShadow.clear().roundRect(x,y,width,height,radius).fill({color:P.ink});
}
export function placePaperShadow(v,light,lift,u) {
  const r=(v.shadowReach||1)*(1+lift*.55),up=lift*PAPER.lift.px*u;
  v.paperShadow.position.set(light.x*r+up*.35,light.y*r+up);
}
// Work waiting at a part is a deck of slips under its card. The deck thickens as the line grows, and the card says how long it is.
function drawWaiting(v,P,x,y,width,k) {
  if(!v.live||!(v.queue>1))return;
  const g=v.paperOutline,deck=Math.min(6,Math.ceil(Math.log10(v.queue+1)*1.4));
  for(let i=deck;i>0;i--)g.rect(x+i*3*k,y,width-i*6*k,i*3.2*k).fill({color:i%2?P.card:P.paper}).stroke({color:P.ink,width:1.5*k});
}
// The one number that matters about a part while the day runs.
function reading(v,short) {
  if(v.down)return short?'down':'';
  if(!v.live)return '';
  if(v.failRps>.5)return short?`${countRate(v.failRps)}/s lost`:`${Math.round(v.failRps).toLocaleString('en-US')}/s rejected`;
  if(v.queue>1)return `${short&&v.queue>=1000?countRate(v.queue):Math.round(v.queue).toLocaleString('en-US')} waiting`;
  if(v.cat==='clients')return `${countRate(v.outRps||0)}/s`;
  return short?`${Math.round(v.du*100)}% busy`:`${Math.max(0,Math.round((1-v.du)*100))}% headroom`;
}
// Corner marks: what just hit this part, and whether it is over its limit or down. A mark is a shape as well as a colour.
function drawMarks(v,kit,x,y,width,k) {
  const over=v.live&&v.status>=3;
  v.statusG.visible=over;
  if(over){v.statusG.context=kit.glyphs.status[Math.min(4,v.status)];v.statusG.position.set(x+width-2*k,y+1*k);v.statusG.scale.set(1.12*k);}
  v.badge.visible=!!v.event&&v.badgeReady!==false;
  if(v.event){const pop=v.eventPop??1;v.badge.position.set(x-3*k,y-4*k);v.badge.scale.set(k*pop);}
  v.valid.renderable=!v.live;
}
export function drawPaperLoad(v,kit,strong=false) {
  const P=kit.P,b=PAPER.bar,g=v.busy,load=v.live&&!v.down?Math.max(0,Math.min(1,v.du)):0;
  const compact=v.paperCompact;
  if (compact) return drawPaperCompact(v, kit, strong);
  for(const item of [v.busy,v.paperOutline,v.paperStatus,v.valid,v.lock,v.regionC])item.scale.set(1);
  v.busy.position.set(0,0);v.paperOutline.position.set(0,0);
  const unitsWidth=preparePaperUnits(v,P),titleWidth=PAPER.title.width-(unitsWidth?unitsWidth+PAPER.units.gap:0);
  drawPaperUnits(v,P,PAPER.units.right,PAPER.title.y,unitsWidth);
  const headerInk=v.type.endsWith('-lb') ? P.ink : P.card;
  v.paperCard.clear();v.body.visible=true;
  v.body.width=v.body.height=PAPER.body.textureSize;v.body.texture=kit.bodyFor(v.cat,v.status,v.type);
  g.clear().roundRect(b.x,b.y,b.width,b.height,3).fill({color:P.paper});
  if(load>0)g.roundRect(b.x,b.y,b.width*load,b.height,3).fill({color:paperBarColor(v.du)});
  g.roundRect(b.x,b.y,b.width,b.height,3).stroke({color:P.ink,width:b.stroke});
  if(v.down)g.moveTo(86,27).lineTo(99,43).moveTo(99,27).lineTo(86,43).stroke({color:P.bad,width:3});
  v.drawnU=v.du;v.drawnColor=paperBarColor(v.du);
  // Paper replaces the old decoration layers, including the duplicated outside label.
  for(const key of ['labelT','labelBg','leader','retryG','pile','pulse','lead','rejected','chip','pool','poolT'])v[key].visible=false;
  v.paperTitle.visible=true;v.paperStatus.visible=v.paperReading.visible=!compact;
  v.paperTitle.anchor.set(0,.5);v.paperTitle.position.set(PAPER.title.x,PAPER.title.y);
  v.paperTitle.scale.set(1);v.paperTitle.style.wordWrap=!compact;
  v.paperTitle.text=compact?v.paperShortName:v.label;v.paperTitle.style.fill=headerInk;
  v.paperTitle.style.fontSize=compact?30:PAPER.title.size;v.paperTitle.style.lineHeight=compact?32:18;
  v.paperTitle.style.wordWrapWidth=titleWidth;
  if(v.paperTitle.height>38)v.paperTitle.text=v.paperShortName;
  if(v.paperTitle.width>titleWidth)v.paperTitle.scale.set(titleWidth/v.paperTitle.width);else v.paperTitle.scale.set(1);
  v.paperStatus.anchor.set(0,.5);v.paperStatus.position.set(PAPER.status.x,PAPER.status.y);
  v.paperStatus.text=v.cat==='clients'&&v.live?'sending':v.type.endsWith('-lb')&&v.live&&!v.down&&v.du<=1?'routing':paperStatus(v.live,v.down,v.du);
  v.paperStatus.style.fill=v.down||v.du>1?P.bad:P.ink;
  v.paperReading.anchor.set(1,.5);v.paperReading.position.set(100,PAPER.status.y);
  v.paperReading.text=reading(v,false);v.paperReading.scale.set(1);const room=192-v.paperStatus.width-8;v.paperReading.scale.set(Math.min(1,Math.max(0,room)/Math.max(1,v.paperReading.width)));
  v.paperReading.style.fill=P.ink;
  v.icon.position.set(PAPER.icon.x,PAPER.icon.y);v.icon.width=v.icon.height=PAPER.icon.size;v.icon.tint=headerInk;
  v.valid.position.set(124,37);v.lock.position.set(93,37);v.regionC.position.set(0,-74);
  const o=v.paperOutline;o.clear();
  v.paperBox={x:-116.25,y:-60.25,width:238.5,height:124.5};
  v.renderHalf=PAPER.body.width/2;v.renderWidth=PAPER.body.width;v.renderHeight=PAPER.body.height;v.portHalf=PAPER.wire.port;
  if(strong)o.roundRect(-115,-59,230,118,8).stroke({color:P.ink,width:4.5});
  if(v.live&&v.status>=3)o.roundRect(-115,-59,230,118,8).stroke({color:P.tomato,width:4});
  if(v.paperSelected)o.roundRect(-121,-65,242,130,12).stroke({color:P.blue,width:3});
  paperShadow(v,P,-116.25,-60.25,232.5,120.5,9,1);
  drawWaiting(v,P,-111,59,222,1);
  drawMarks(v,kit,-115,-59,230,1.15);
}
// Compact cards are laid out in CSS pixels, then mapped back into the world. Text is
// never squeezed to fit: the cream header grows to its measured name and ink glyph.
function drawPaperCompact(v, kit, strong) {
  const P=kit.P,d=PAPER.detail,z=v.paperZoom||1,k=(v.paperGrow||1)/(z*Math.abs(v.c.scale.x||1)),g=v.paperCard,over=v.live&&v.status>=3&&!v.down;
  const title=v.paperTitle;
  for(const key of ['labelT','labelBg','leader','retryG','pile','pulse','lead','rejected','chip','pool','poolT','paperStatus'])v[key].visible=false;
  v.busy.scale.set(1);v.busy.position.set(0,0);v.paperOutline.clear();v.body.visible=false;title.visible=true;title.text=v.paperShortName||v.label;
  title.anchor.set(0,.5);title.style.wordWrap=false;title.style.fontSize=d.namePx;title.style.lineHeight=18;title.style.fill=P.ink;title.scale.set(k);
  const unitsWidth=preparePaperUnits(v,P,k);
  const width=Math.max(d.minWidth,title.width/k+d.glyphPx+24+(unitsWidth?unitsWidth+PAPER.units.gap:0)),tall=v.paperTall&&(v.live||v.down),height=d.height+(tall?d.reading:0),row=tall?-1-d.reading/2:-1,x=-width/2,y=-height/2;
  const band=v.type.endsWith('-lb')?P.yellow:P.cat[v.cat];
  g.clear();
  if(v.paperSelected)g.roundRect((x-3.5)*k,(y-3.5)*k,(width+7)*k,(height+7)*k,7*k).stroke({color:P.blue,width:2*k});
  g.roundRect(x*k,y*k,width*k,height*k,4*k).fill({color:v.down?PAPER.down:over?PAPER.hurt:P.card})
    .rect((x+1)*k,(y+1)*k,(width-2)*k,4*k).fill({color:over?P.tomato:band})
    .roundRect(x*k,y*k,width*k,height*k,4*k).stroke({color:P.ink,width:(strong?3:1.5)*k});
  paperShadow(v,P,(x-.75)*k,(y-.75)*k,(width+1.5)*k,(height+1.5)*k,4.5*k,.52*k);
  title.position.set((x+8+d.glyphPx+6)*k,row*k);
  drawPaperUnits(v,P,width/2-6,row,unitsWidth,k);
  const r=v.paperReading;r.visible=tall;
  if(tall){
    r.text=reading(v,true);r.anchor.set(0,.5);r.style.fill=over||v.down?P.bad:P.ink;r.scale.set(k);
    r.scale.set(k*Math.min(1,(width-14)*k/Math.max(1,r.width)));r.position.set((x+8)*k,(height/2-16)*k);
  }
  v.icon.visible=true;v.icon.position.set((x+8+d.glyphPx/2)*k,row*k);v.icon.width=v.icon.height=d.glyphPx*k;v.icon.tint=P.ink;
  const b=v.busy,load=v.live&&!v.down?Math.max(0,Math.min(1,v.du)):0;
  b.clear().rect((x+6)*k,(height/2-7)*k,(width-12)*k,3*k).fill({color:P.paper});
  if(load)b.rect((x+6)*k,(height/2-7)*k,(width-12)*load*k,3*k).fill({color:paperBarColor(v.du)});
  b.rect((x+6)*k,(height/2-7)*k,(width-12)*k,3*k).stroke({color:P.ink,width:.75*k});
  const crossX=width/2-(unitsWidth?unitsWidth+16:8);
  if(v.down)b.moveTo(crossX*k,(row-11)*k).lineTo((crossX+5)*k,(row-6)*k).moveTo((crossX+5)*k,(row-11)*k).lineTo(crossX*k,(row-6)*k).stroke({color:P.bad,width:1.5*k});
  v.paperBox={x:(x-.75)*k,y:(y-.75)*k,width:(width+4.5)*k,height:(height+4.5)*k};
  v.renderHalf=width*k/2;v.renderWidth=width*k;v.renderHeight=height*k;v.portHalf=(width/2+2)*k;
  v.valid.position.set((width/2+8)*k,0);v.valid.scale.set(k);v.lock.visible=v.regionC.visible=false;
  drawWaiting(v,P,(x+2)*k,height/2*k,(width-4)*k,k*.8);
  drawMarks(v,kit,x*k,y*k,width*k,k);
  v.drawnU=v.du;v.drawnColor=paperBarColor(v.du);
}
function countRate(n){return n>=1000?`${(n/1000).toFixed(1)}K`:String(Math.round(n));}

// Only the first-limit reading needs an outside caption. Reserve its full ink box for wires.
export function layoutPaperLabels(list,camera,area,P) {
  // the caption grows with the cards on a big screen, in quarter steps so the text is not set again for every zoom frame
  const z=camera.zoom,big=Math.max(1,Math.min(2,Math.round(z*4)/4)),free={x:area?.l||8,y:area?.t||8,right:camera.size.w-(area?.r||8),bottom:camera.size.h-(area?.b||8)};
  const bodies=list.map(v=>{const p=camera.worldToScreen(v.x,v.y),b=v.paperBox||{x:-119,y:-63,width:240,height:126};return{x:p.x+b.x*z,y:p.y+b.y*z,width:b.width*z,height:(v.queue>1?Math.max(b.height,-b.y+(v.paperCompact?v.renderHeight/2+18/z:80)):b.height)*z};});
  const occupied=[...bodies,...(area?.blocks||[])];let changed=false;
  for(const v of list){
    const previous=v.paperGeometry,p=camera.worldToScreen(v.x,v.y);
    v.labelT.visible=false;v.nameCaption=null;v.captionBoxes=[];v.factCaption=null;v.evidenceBg.clear();v.leader.clear();
    const t=v.evidenceT;t.visible=v.live&&(v.isLead||t.text.startsWith('First limit'));t.renderable=false;
    if(t.visible){
      const text=t.text.replace(/^First limit(?:[.\n]\s*)?/,'').replace(/[×↶]/g,'').trim().split('\n').map(s=>s.trim());
      t.text='First limit. '+text.join(', ');t.style.fontSize=12*big;t.style.fill=P.ink;t.style.wordWrap=true;t.style.wordWrapWidth=Math.min(350*big,free.right-free.x-24*big);t.style.align='left';t.style.lineHeight=16*big;t.scale.set(1/z);t.anchor.set(0,0);
      const width=t.width*z+20*big,height=t.height*z+14*big;
      const base={x:Math.max(free.x,Math.min(free.right-width,p.x-115*z)),y:p.y-59*z-height-14,width,height};
      const xs=[base.x,free.x,free.right-width,...occupied.flatMap(b=>[b.x-width-8,b.x+b.width+8])];
      const ys=[base.y,...occupied.flatMap(b=>[b.y-height-12,b.y+b.height+12]),free.y];
      let box=null,best=Infinity;
      // it keeps clear air around every card, and closes up against one only where nothing else fits
      for(const gap of [8,0])if(!box)for(const y of ys)for(const x of xs){const r={x,y,width,height},d=Math.abs(y-base.y)+Math.abs(x-base.x);if(x>=free.x&&y>=free.y&&x+width<=free.right&&y+height<=free.bottom&&!occupied.some(b=>x<b.x+b.width+gap&&x+width>b.x-gap&&y<b.y+b.height+gap&&y+height>b.y-gap)&&d<best){box=r;best=d;}}
      if(box){
        t.renderable=true;t.position.set((box.x-p.x+10*big)/z,(box.y-p.y+7*big)/z);
        const x=(box.x-p.x)/z,y=(box.y-p.y)/z,w=width/z,h=height/z;
        v.evidenceBg.roundRect(x+3/z,y+2/z,w,h,6/z).fill({color:P.ink}).roundRect(x,y,w,h,6/z).fill({color:P.tomato}).stroke({color:P.ink,width:2/z});v.evidenceBg.visible=true;
        v.factCaption={x,y,width:w,height:h};v.captionBoxes=[{id:v.id,x:v.x+x-3/z,y:v.y+y-3/z,width:w+6/z,height:h+6/z}];occupied.push(box);
      }
    }
    v.paperGeometry=JSON.stringify([v.renderWidth,v.renderHeight,v.captionBoxes]);if(previous!==v.paperGeometry)changed=true;
  }
  return changed;
}

// Round the existing obstacle route, using a sampled quadratic at each bend. All consumers
// (dashes, particles, hit testing) get the same arc-length lookup instead of sharp corners.
export function paperRoute(lut,points,obstacles=[],from=null,to=null) {
  // Prefer the bench's flowing S curve when it has a clear corridor.
  const a=points[0],b=points.at(-1),sign=b[0]>=a[0]?1:-1,h=Math.max(36,Math.abs(b[0]-a[0])*.5);
  const curve=[];
  for(let i=0;i<=64;i++){const t=i/64,u=1-t;curve.push([u*u*u*a[0]+3*u*u*t*(a[0]+sign*h)+3*u*t*t*(b[0]-sign*h)+t*t*t*b[0],u*u*u*a[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t*t*t*b[1]]);}
  const blocked=curve.some(([x,y])=>obstacles.some(r=>!(r.body&&(r.id===from||r.id===to))&&x>r.x-3&&x<r.x+r.width+3&&y>r.y-3&&y<r.y+r.height+3));
  if(obstacles.length&&!blocked)return routedLut(lut,curve);

  const simple=points.filter((p,i)=>!i||i===points.length-1||(p[0]-points[i-1][0])*(points[i+1][1]-p[1])!==(p[1]-points[i-1][1])*(points[i+1][0]-p[0]));
  const out=[simple[0]];
  for(let i=1;i<simple.length-1;i++){
    const a=simple[i-1],b=simple[i],c=simple[i+1],ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]);
    const r=Math.min(PAPER.wire.radius,ab/2,bc/2);if(!r)continue;
    const start=[b[0]+(a[0]-b[0])*r/ab,b[1]+(a[1]-b[1])*r/ab],end=[b[0]+(c[0]-b[0])*r/bc,b[1]+(c[1]-b[1])*r/bc];
    out.push(start);
    for(let k=1;k<=12;k++){const t=k/12,u=1-t;out.push([u*u*start[0]+2*u*t*b[0]+t*t*end[0],u*u*start[1]+2*u*t*b[1]+t*t*end[1]]);}
  }
  out.push(simple.at(-1));return routedLut(lut,out);
}
const pen={};
// A wire is one smooth ink line. A new one is drawn from its source by a moving pen, then rings once like a plucked string.
export function drawPaperEdge(v,env,highlighted) {
  const g=v.g,lut=v.lut,P=env.kit().P,w=PAPER.wire,age=v.age??Infinity;g.clear();
  v.drawnTime=env.visualTime();v.drawnHi=highlighted;v.drawnRps=v.rps;v.drawnBand=v.band;v.drawnBandColor=v.bandColor;v.drawnZoom=env.zoom?.()||1;
  if(!v.ok||age<=0)return;
  // Zoomed out, a wire keeps its weight on screen instead of thinning to a hair.
  const px=1/Math.max(.05,v.drawnZoom),width=Math.max(w.width,w.screen*px)*(env.highContrast?.()?1.6:1),u=width/w.width;
  // With less motion there are no moving requests, so the wire swells into a still pipe in their colour.
  const pipe=env.reduced()&&v.carries!==false&&v.band>0?v.band*u:0;
  const half=pipe?pipe/2+width+3*u:w.arrowHalf*u,arrow=pipe?half*1.7:w.arrowLength*u;
  const t=Math.max(0,Math.min(1,age/w.drawMs)),reach=lut.len*(1-(1-t)**3),end=Math.max(0,reach-arrow*.7);
  const since=age-w.drawMs,swing=since>0&&since<w.pluckMs?Math.min(8*px,lut.len*.035)*Math.exp(-since/110)*Math.sin(since/22):0;
  const at=s=>{lutAt(lut,s,pen);const off=swing?swing*Math.sin(Math.PI*s/lut.len):0;return[pen.x-pen.ty*off,pen.y+pen.tx*off];};
  const line=()=>{
    g.moveTo(...at(0));
    const count=lut.segs||64;
    for(let i=1;i<=count&&lut.cum[i]<end;i++)g.lineTo(...at(lut.cum[i]));
    g.lineTo(...at(end));
  };
  if(v.carries!==false)line();
  else for(let s=0;s<end;s+=(w.dash+w.gap)*u){
    g.moveTo(...at(s));g.lineTo(...at(Math.min(end,s+w.dash*u)));
  }
  g.stroke({color:P.ink,width:pipe?pipe+2*width:width,cap:'butt',join:'round'});
  if(pipe){line();g.stroke({color:v.bandColor,width:pipe,cap:'butt',join:'round'});}
  const [x,y]=at(reach),tx=pen.tx,ty=pen.ty,tip=(px0,py0)=>g.poly([px0,py0,px0-tx*arrow-ty*half,py0-ty*arrow+tx*half,px0-tx*arrow+ty*half,py0-ty*arrow-tx*half]);
  tip(x,y);
  g.fill({color:P.ink});
  // With no moving requests to show the way, marks along the wire carry the direction instead.
  if(env.reduced()&&v.rps>.01&&v.carries!==false){
    const step=w.chevrons*u;
    for(let s=step*.6;s<lut.len-step*.5;s+=step){lutAt(lut,s,pen);g.poly([pen.x+pen.tx*6*u,pen.y+pen.ty*6*u,pen.x-pen.tx*5*u-pen.ty*5*u,pen.y-pen.ty*5*u+pen.tx*5*u,pen.x-pen.tx*5*u+pen.ty*5*u,pen.y-pen.ty*5*u-pen.tx*5*u]);}
    g.fill({color:pipe?P.card:P.ink});
  }
  // Focus adds small endpoint rings without changing the wire's weight.
  if(highlighted&&g.circle)g.circle(lut.p0x,lut.p0y,4*u).fill({color:P.card}).stroke({color:P.ink,width});
}
