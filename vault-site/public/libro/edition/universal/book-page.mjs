import {portrait,observeLayout} from '../../screen-layout.mjs';
import {outcomes,checkGrades,checkSources} from '../../check-contract.mjs';
import {contour,drawBurn} from '/dm/libro/editorial/artwork.mjs';
import {resolvePage} from './contract.mjs';
import {cropRect,EditorialCamera} from '/dm/libro/editorial/camera.mjs';
const el=(tag,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;return n};
const stylesheet=new URL('./page.css',import.meta.url);
// Load the legacy display fonts asynchronously, without delaying editor/reader initialization.
let fontsRequested=false;function requestEditorialFonts(){if(fontsRequested)return;fontsRequested=true;const link=el('link');link.rel='stylesheet';link.href='https://fonts.googleapis.com/css2?family=Almendra+SC&family=Germania+One&family=MedievalSharp&display=swap';document.head.append(link)}
const textNode=(value)=>document.createTextNode(String(value));
const known=(v,def)=>v===undefined?def:v;
function apply(n,s={}){
 const overlay=s.position==='overlay';
 n.dataset.position=overlay?'overlay':'flow';
 if(overlay){n.style.left=known(s.x,0)+'%';n.style.top=known(s.y,0)+'%';if(s.height!==undefined)n.style.height=s.height+'%'}
 if(overlay&&s.anchorY!=='top'&&s.bottomAnchor!==undefined){n.style.top='auto';n.style.bottom=s.bottomAnchor+'%'}
 if(s.width!==undefined)n.style.width=s.width+'%';
 if(s.ratio)n.style.aspectRatio=String(s.ratio);
 if(s.z!==undefined)n.style.zIndex=s.z;
 if(s.opacity!==undefined)n.style.opacity=s.opacity;
 if(s.rotation||s.scale!==undefined)n.style.transform='rotate('+known(s.rotation,0)+'deg) scale('+known(s.scale,1)+')';
 for(const [key,prop] of [['gap','gap'],['padding','padding'],['fontSize','fontSize'],['radius','borderRadius']])if(s[key]!==undefined)n.style[prop]=s[key]+'px';
 if(s.align)n.style.textAlign=s.align;
 if(s.color)n.style.color=s.color;
 if(s.background)n.style.backgroundColor=s.background;
 if(s.borderColor){n.style.borderColor=s.borderColor;n.style.borderStyle='solid';n.style.borderWidth='1px'}
 if(s.overflow)n.style.overflow=s.overflow;
 if(s.direction)n.style.flexDirection=s.direction;
 if(s.blur)n.style.filter='blur('+s.blur+'px)';
 if(s.fadeTop||s.fadeBottom)n.style.maskImage='linear-gradient(to bottom, transparent 0%, black '+(s.fadeTop??0)+'%, black '+(100-(s.fadeBottom??0))+'%, transparent 100%)';
 applyFinish(n,s);
}

function rgba(hex,opacity){const h=(hex||'#000000').slice(1);if(hex==='transparent')return 'transparent';return 'rgba('+[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).join(',')+','+opacity/100+')'}
function applyFinish(n,s){
 if(s.fontFamily&&/Germania One|Almendra SC|MedievalSharp/i.test(s.fontFamily))requestEditorialFonts();
 for(const k of ['fontFamily','fontWeight','fontStyle','lineHeight','textTransform','textDecoration','borderStyle'])if(s[k]!==undefined)n.style[k]=String(s[k]);
 if(s.letterSpacing!==undefined)n.style.letterSpacing=s.letterSpacing+'px';
 if(s.borderWidth!==undefined){n.style.borderWidth=s.borderWidth+'px';if(s.borderWidth&&!s.borderStyle)n.style.borderStyle='solid'}
 if(s.strokeWidth!==undefined){n.style.webkitTextStroke=s.strokeWidth+'px '+(s.strokeColor??'#181821');n.style.paintOrder='stroke fill'}
 for(const [prefix,prop] of [['shadow','textShadow'],['boxShadow','boxShadow']]){if(s[prefix+'Opacity']!==undefined)n.style[prop]=s[prefix+'Opacity']?[(s[prefix+'X']??0)+'px',(s[prefix+'Y']??3)+'px',(s[prefix+'Blur']??10)+'px',rgba(s[prefix+'Color'],s[prefix+'Opacity'])].join(' '):'none'}
 for(const [k,prop,unit] of [['indent','--indent','em'],['paragraphGap','--paragraph-gap','em'],['capitalSize','--capital-size',''],['columnGap','--column-gap','px'],['optionGap','--option-gap','px'],['optionPadding','--option-padding','px'],['symbolSize','--symbol-size','px']])if(s[k]!==undefined)n.style.setProperty(prop,s[k]+unit);
 if(s.capital)n.classList.add('capital');
 if(s.columns&&s.columns>1&&n.classList.contains('copy')&&n.tagName!=='H2'){n.style.columnCount=s.columns;n.style.columnGap='var(--column-gap,24px)'}
 if(s.paperTexture){n.classList.add('paper-texture');n.style.setProperty('--paper-opacity',(s.paperOpacity??65)/100);n.style.setProperty('--paper-blend',s.paperBlend??'multiply');n.style.setProperty('--paper-size',s.paperSize?s.paperSize+'%':'cover')}
 if(s.ruleWidth>0&&n.tagName==='H2'){const rule=el('span','title-ornament');rule.setAttribute('aria-hidden','true');rule.textContent='◇';rule.style.width=s.ruleWidth+'px';rule.style.color=s.ruleColor??'#fff3df';rule.style.marginTop=(s.ruleGap??10)+'px';rule.style.opacity=(s.ruleOpacity??100)/100;n.append(rule)}
}
const burnArt=new Image();burnArt.src='/dm/libro/editorial/assets/burn.png';
function edgeFinish(n,s,observerList){
 if(!s.edgeMask||s.edgeMask==='none')return;
 const edgeSide=s.edgeSide??'bottom',side={bottom:'top',top:'bottom',left:'right',right:'left'}[edgeSide],vertical=side==='top'||side==='bottom',settings={mask:s.edgeMask,thick:s.edgeThickness??4,burn:s.burnOpacity??100,burnSide:s.burnSide??'paper'};
 const canvas=el('canvas','burn-edge');canvas.width=canvas.height=768;canvas.setAttribute('aria-hidden','true');canvas.style.opacity=settings.burn/100;canvas.style.mixBlendMode=s.burnBlend??'multiply';n.append(canvas);
 const draw=()=>{if(!n.isConnected||!n.clientWidth||!n.clientHeight)return;const g=contour(settings,n.clientWidth,n.clientHeight,vertical);
 const orient=(x,y)=>side==='right'?[100-x,y]:side==='top'?[y,x]:side==='bottom'?[y,100-x]:[x,y];
 const points=[orient(0,0)];for(let i=0;i<=200;i++)points.push(orient(g.edge(i/2),i/2));points.push(orient(0,100));
 n.querySelector('.edge-image-viewport').style.clipPath='polygon('+points.map(([x,y])=>x.toFixed(3)+'% '+y.toFixed(3)+'%').join(',')+')';
 drawBurn(canvas,burnArt,settings,g,side);
 };
 const ro=new ResizeObserver(draw);ro.observe(n);burnArt.addEventListener('load',draw);observerList.push(()=>{ro.disconnect();burnArt.removeEventListener('load',draw)});requestAnimationFrame(draw);
}

function tintFilter(n,id,color){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),filter=document.createElementNS(ns,'filter'),flood=document.createElementNS(ns,'feFlood'),composite=document.createElementNS(ns,'feComposite');svg.setAttribute('aria-hidden','true');svg.style.cssText='position:absolute;width:0;height:0;pointer-events:none';filter.id=id;filter.setAttribute('color-interpolation-filters','sRGB');flood.setAttribute('flood-color',color);flood.setAttribute('result','tint');composite.setAttribute('in','tint');composite.setAttribute('in2','SourceAlpha');composite.setAttribute('operator','in');filter.append(flood,composite);svg.append(filter);n.append(svg);return 'url(#'+id+')'}
function skin(n,prefix,a){if(!a)return;const c=a.slice;n.style.setProperty('--'+prefix+'-image','url("'+a.src+'")');n.style.setProperty('--'+prefix+'-slice',[c.top,c.right,c.bottom,c.left].map(x=>x+'%').join(' ')+' fill');n.style.setProperty('--'+prefix+'-width',c.width+'px');n.classList.add('has-'+prefix)}
function svgDie(){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('aria-hidden','true');path.setAttribute('d','M16 2 29 9 29 23 16 30 3 23 3 9Z M16 2 8 12 3 23 M16 2 24 12 29 23 M8 12 24 12 16 30Z');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.5');svg.append(path);return svg}
function symbol(a){if(a.cell){const c=a.cell,n=el('span','symbol sprite');n.setAttribute('aria-hidden','true');n.style.backgroundImage='url("'+a.src+'")';n.style.backgroundSize=(c.columns*100)+'% '+(c.rows*100)+'%';n.style.backgroundPosition=(c.columns===1?0:c.column/(c.columns-1)*100)+'% '+(c.rows===1?0:c.row/(c.rows-1)*100)+'%';return n}const im=el('img','symbol');im.src=a.src;im.alt='';return im}
function choiceSkin(n,s={}){skin(n,'normal',s.normal);skin(n,'hover',s.hover);skin(n,'selected',s.selected)}
function historyEntry(h,defaults,editorial=false){
 const n=el('div','history-entry '+h.kind);n.dataset.historyId=h.id;
 if(h.kind==='choice'){n.classList.add('choice-row','chosen');choiceSkin(n,{...defaults,...h.skin});n.append(textNode(h.text));return n}
 if(h.kind==='check'){
  const c=h.check,head=el('div','result-head');head.dataset.checkId=c.id;head.classList.add(c.outcome);head.append(svgDie());const badge=el('span','result-badge');badge.textContent=c.skillName+' · '+outcomes[c.outcome]+' ('+c.roll+')';head.append(badge);n.append(head);
  const body=h.text||c.consequence;if(body){const p=el('p','result-prose');p.textContent=body;n.append(p)}
  const details=el('details','result-details'),summary=el('summary');summary.textContent='Ver tirada y modificadores';details.append(summary);const dl=el('dl');const row=(label,value)=>{const dt=el('dt'),dd=el('dd');dt.textContent=label;dd.textContent=value;dl.append(dt,dd)};row('Personaje',c.actorName);row('Habilidad base',c.base+'%');if(c.breakdown)row('Dificultad inicial',checkGrades[c.breakdown.baseDifficulty]);row('Dificultad efectiva',c.difficulty);row('Umbral efectivo',c.target+'%');row(c.dice,c.roll);details.append(dl);if(c.breakdown){const list=el('ul');for(const m of c.breakdown.conditions){const li=el('li'),grade=checkGrades[m.grade];li.textContent=checkSources[m.source]+': '+m.reason+' · '+grade+(m.grade==='standard'?' (sin penalización)':c.breakdown.rule==='most-severe'?(grade===c.difficulty?' (grado efectivo)':' (no se acumula)'):'');list.append(li)}details.append(list);if(c.breakdown.rule==='most-severe'){const note=el('p','detail-source');note.textContent='Prevalece el grado más severo; las condiciones no se suman.';details.append(note)}}else{const p=el('p','detail-missing');p.textContent='El registro no contiene un desglose de condiciones autorizado.';details.append(p)}const reason=el('p','detail-reason');reason.textContent=c.reason;details.append(reason);if(c.formula){const f=el('p','formula');f.textContent=c.formula;details.append(f)}n.append(details);return n
 }
 if(h.kind==='attack'){const head=el('div','result-head attack-result'),badge=el('span','result-badge');badge.textContent=h.title;head.append(svgDie(),badge);n.append(head)}
 const p=el('p',h.kind==='attack'?'result-prose':'');if(h.speaker&&!editorial){const strong=el('strong','speaker');strong.textContent=h.speaker+': ';p.append(strong)}p.append(textNode(h.text??''));n.append(p);return n
}
export class BookUniversalPage extends HTMLElement{
 #document=null;#observer;#resolved=null;#view=null;#images=new Map();#busy=false;#handler=null;#generation=0;#cameras=[];#edgeCleanups=[];#stopLayout;#viewportChanged=()=>{if(this.#document&&this.#view!==this.view)this.#render(this.#document)};
 constructor(){
  super();const root=this.attachShadow({mode:'open'}),link=el('link');link.rel='stylesheet';link.href=stylesheet;this.surface=el('article','surface');this.surface.setAttribute('aria-label','Página de aventura');root.append(link,this.surface);
  this.#observer=new ResizeObserver(()=>{if(this.#document&&this.#view!==this.view)this.#render(this.#document)});
 }
 connectedCallback(){this.#observer.observe(this);this.#stopLayout=observeLayout(this.#viewportChanged);if(this.#document)this.#render(this.#document)}
 disconnectedCallback(){this.#observer.disconnect();this.#stopLayout?.();this.#stopCameras()}
 #stopCameras(){for(const c of this.#cameras)c.camera.stop();this.#cameras=[];for(const dispose of this.#edgeCleanups)dispose();this.#edgeCleanups=[]}
 previewCamera(mode='play'){if(!['start','end','play'].includes(mode))throw Error('Modo de cámara inválido');this.setAttribute('camera-preview',mode==='play'?'start':mode);for(const c of this.#cameras)c.run(mode)}
 static get observedAttributes(){return ['preview-view']}
 attributeChangedCallback(){if(this.#document&&this.#view!==this.view)this.#render(this.#document)}
 get view(){const v=this.getAttribute('preview-view');if(['mobile','desktop','fold'].includes(v))return v;const w=this.clientWidth||document.documentElement.clientWidth,h=document.documentElement.clientHeight;return w<=600||this.hasAttribute('viewport-aware')&&portrait()?'mobile':w<=900?'fold':'desktop'}
 get document(){return this.#document?structuredClone(this.#document):null}
 set document(value){this.setPage(value)}
 setPage(value){const next=structuredClone(value);resolvePage(next,'mobile');resolvePage(next,'desktop');resolvePage(next,'fold');this.#render(next);this.#document=next;return this}
 setChoiceHandler(handler){if(handler!==null&&typeof handler!=='function')throw new TypeError('Handler inválido');this.#handler=handler;return this}
 get pageId(){return this.#resolved?.pageId??null}
 #render(doc){
  this.#stopCameras();const view=this.view,r=resolvePage(doc,view),previous=this.#images,images=new Map(),oldPage=this.#resolved?.pageId;
  if(oldPage!==r.pageId){this.#generation++;this.#busy=false}
  const fragment=document.createDocumentFragment();
  const build=(item)=>{
   const {id,type,style,value,children}=item;let n;
   if(type==='image'){
    n=el('figure','image');const im=el('img');im.src=value.src;im.alt=value.alt;im.draggable=false;im.style.objectFit=style.fit??'contain';im.style.objectPosition=known(style.objectX,50)+'% '+known(style.objectY,50)+'%';const imageViewport=style.edgeMask&&style.edgeMask!=='none'?el('div','edge-image-viewport'):n;if(imageViewport!==n)n.append(imageViewport);imageViewport.append(im);images.set(id,value);
    if(style.cameraEnabled){const settings={cameraEnabled:true,cameraStartX:50,cameraStartY:50,cameraStartZoom:1,cameraEndX:50,cameraEndY:50,cameraEndZoom:1.25,cameraDuration:4,cameraEasing:'ease-in-out',...style};const paint=()=>{if(!im.naturalWidth||!n.clientWidth||!n.clientHeight)return;const c=cropRect(im.naturalWidth/im.naturalHeight,n.clientWidth/n.clientHeight,camera.pose(settings));Object.assign(im.style,{width:(100/c.width)+'%',height:(100/c.height)+'%',left:(-100*c.x/c.width)+'%',top:(-100*c.y/c.height)+'%',right:'auto',bottom:'auto',objectFit:'fill',objectPosition:'center'})};const camera=new EditorialCamera(paint);const run=mode=>{camera.stop();if(mode==='play')camera.play(settings);else{camera.progress=mode==='end'?1:0;paint()}};const entry={camera,run};this.#cameras.push(entry);im.addEventListener('load',()=>{if(this.#cameras.includes(entry))paint()});requestAnimationFrame(()=>{if(this.#cameras.includes(entry))run(this.getAttribute('camera-preview')||'play')})}
    const old=previous.get(id);if(old&&old.src!==value.src&&style.transition==='fade'&&style.duration>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const prior=el('img','prior');prior.src=old.src;prior.alt='';prior.setAttribute('aria-hidden','true');prior.style.objectFit=im.style.objectFit;prior.style.objectPosition=im.style.objectPosition;imageViewport.append(prior);
      const animation=prior.animate([{opacity:1},{opacity:0}],{duration:style.duration,fill:'forwards'});animation.finished.then(()=>prior.remove(),()=>prior.remove());
    }
   }else if(type==='text'){
    n=el(item.role==='heading'?'h2':'div','copy');const values=Array.isArray(value)?value:[value];for(const v of values){if(item.role==='heading')n.append(textNode(v));else{const p=el('p');p.textContent=String(v);n.append(p)}}
   }else if(type==='group'){n=el('div','group');n.append(...children.map(build))}
   else if(type==='slot'){n=el('div','embedded');const s=el('slot');s.name=item.slotName;n.append(s)}
   else if(type==='interaction'){
    n=el('section','interaction');n.setAttribute('aria-label','Opciones de la situación');
    const a=r.interaction,k=item.skin??{},defaults={normal:k.optionNormal,hover:k.optionHover,selected:k.optionSelected};
    skin(n,'panel',k.panelSkin);
    if(style.editorialPanel){n.classList.add('editorial-panel');n.style.setProperty('--history-height',(style.historyHeight??300)+'px');n.style.setProperty('--panel-outline',style.panelOutlineColor??'#a79a8377');if(style.panelTint&&style.panelTint!=='transparent')n.style.setProperty('--panel-filter',tintFilter(n,'skin-tint-panel',style.panelTint));const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.classList.add('pencil-outline');path.setAttribute('d','M1.1 1.4 L38 .9 68 1.3 98.6 .8 99 31 98.5 70 99.1 98.8 61 99 28 98.6 1.3 99.1 .8 68 1.4 32 Z');path.setAttribute('vector-effect','non-scaling-stroke');svg.append(path);n.append(svg)}
    for(const [key,prop,unit] of [['optionWidth','--option-width','%'],['optionFontFamily','--option-font',''],['optionFontSize','--option-font-size','px'],['optionRotation','--option-rotation','deg'],['optionStagger','--option-stagger','px']])if(style[key]!==undefined)n.style.setProperty(prop,style[key]+unit);
    if(style.optionFontFamily&&/Germania One|Almendra SC|MedievalSharp/i.test(style.optionFontFamily))requestEditorialFonts();
    if(style.optionAlign)n.style.setProperty('--option-justify',{left:'start',center:'center',right:'end'}[style.optionAlign]);
    if(style.optionShadowOpacity!==undefined)n.style.setProperty('--option-shadow',style.optionShadowOpacity?'drop-shadow(0px 3px 3px '+rgba('#000000',style.optionShadowOpacity)+')':'none');
    for(const [key,kind] of [['optionTint','normal'],['optionHoverTint','hover'],['optionSelectedTint','selected']])if(style[key]&&style[key]!=='transparent')n.style.setProperty('--'+kind+'-filter',tintFilter(n,'skin-tint-'+kind,style[key]));
    if(style.optionTextColor)n.style.setProperty('--option-text',style.optionTextColor);
    if(style.optionHoverTextColor)n.style.setProperty('--option-hover-text',style.optionHoverTextColor);
    if(style.optionMinHeight)n.style.setProperty('--option-height',style.optionMinHeight+'px');
    const genericQuestion=/^(que haces|que hace|que vas a hacer|que haras|what do you do)[?!.]*$/i.test((a.title??'').normalize('NFD').replace(/\p{M}/gu,'').replace(/^¿/,'').trim());const title=a.options.length===1&&genericQuestion?'':a.title;
    if(title||a.subtitle){const head=el('header','interaction-header');if(title){const h=el('h3');h.textContent=title;head.append(h)}if(a.subtitle){const p=el('p','subtitle');p.textContent=a.subtitle;head.append(p)}n.append(head)}
    const history=el('div','interaction-history');history.append(...a.history.map(h=>historyEntry(h,defaults,style.editorialPanel)));if(style.editorialPanel){history.tabIndex=0;history.setAttribute('role','region');history.setAttribute('aria-label','Historial de la situación');if(a.text){const p=el('p','interaction-text');p.textContent=a.text;history.append(p)}if(history.children.length)n.append(history);if(a.history.some(h=>h.kind==='choice'))requestAnimationFrame(()=>{history.scrollTop=history.scrollHeight})}else{if(a.history.length)n.append(history);if(a.text){const p=el('p','interaction-text');p.textContent=a.text;n.append(p)}}
    const opts=el('div','options');for(const [index,o] of a.options.entries()){const b=el('button','choice-row');b.style.setProperty('--choice-index',index);b.type='button';b.dataset.choiceId=o.id;b.disabled=!!o.disabled||this.#busy;choiceSkin(b,{...defaults,...o.skin});if(o.image)b.append(symbol(o.image));else if(o.skill){const icon=el('span','symbol');icon.append(svgDie());b.append(icon)}const label=el('span','choice-label');label.append(textNode(o.label));if(o.skill){const skill=el('span','choice-skill');skill.textContent='Chequeo · '+o.skill.label;label.append(skill)}b.append(label);b.onclick=()=>this.#choose(r,o,b);opts.append(b)}n.append(opts);
    const status=el('p','status');status.setAttribute('role','status');status.textContent=a.status??'';if(a.terminal&&!status.textContent)status.textContent='Fin de la aventura';n.append(status,...children.map(build));
   }
   n.dataset.elementId=id;n.dataset.kind=type;apply(n,style);if(type==='image')edgeFinish(n,style,this.#edgeCleanups);return n;
  };
  fragment.append(...r.nodes.map(build));this.surface.removeAttribute('style');this.surface.className='surface';apply(this.surface,r.style);this.surface.replaceChildren(fragment);this.dataset.view=view;this.#resolved=r;this.#view=view;this.#images=images;
 }
 async #choose(r,o,b){
  if(this.#busy||o.disabled||this.#resolved!==r)return;
  const detail=Object.freeze({pageId:r.pageId,choiceId:o.id});
  if(!this.#handler){this.dispatchEvent(new CustomEvent('book-page-choice',{detail,bubbles:true,composed:true}));return}
  this.#busy=true;const generation=++this.#generation;const lock=()=>this.surface.querySelectorAll('button[data-choice-id]').forEach(x=>x.disabled=true);lock();
  try{await this.#handler(detail);if(this.#generation===generation&&this.#busy){const status=this.surface.querySelector('.status');if(status)status.textContent='Acción enviada; esperando la situación confirmada.'}}
  catch{if(this.#generation===generation){this.#busy=false;this.#render(this.#document);const status=this.surface.querySelector('.status');if(status)status.textContent='No se confirmó la acción. Podés reintentar.'}}
 }
 // A trusted host may acknowledge a new confirmed snapshot, even on the same page.
 confirmPage(value){this.#generation++;this.#busy=false;return this.setPage(value)}
}
if(!customElements.get('book-universal-page'))customElements.define('book-universal-page',BookUniversalPage);
