import {contentTypes,renderAssets,canonicalId} from '../../arte/asset-catalog.mjs';
import '/libro/edition/universal/book-page.mjs';
import {resolvePage} from '/libro/edition/universal/contract.mjs';
import {template,assets,make} from '/libro/edition/universal/demo-design.mjs';
import {editorialPresets,makeEditorial} from '/libro/edition/universal/editorial-series.mjs';
import {samples} from '/libro/edition/universal/demo-content.mjs';
import {readLocal,writeLocal} from './library.mjs?v=15';
import {cropRect} from './camera.mjs';

const $=id=>document.getElementById(id),copy=structuredClone;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const opt=(v,t=v)=>{const n=el('option','',t);n.value=v;return n};
const id=()=> 'layer-'+crypto.randomUUID().slice(0,8);
const boards=[...document.querySelectorAll('.artboard')],pages=boards.map(b=>b.querySelector('book-universal-page'));
const initial=(key='builtin')=>({template:copy(editorialPresets.find(p=>p.key===key)?.template??template),assets:copy(assets),previewBindings:{}});
const storageKey='universal-library-v1';
let state=initial(),selected=null,tab='design',scope='base',scene=samples[0].id,past=[],future=[],dirty=false,saving=false,library={designs:[]},current='builtin',revision=1,drag=null,cameraMode='start';
const names={image:'Imagen',text:'Texto',group:'Grupo',slot:'Contenido',interaction:'Interacción'};
const symbols={image:'▧',text:'T',group:'▱',slot:'▤',interaction:'☷'};
const defaults={position:'flow',x:0,y:0,width:100,height:100,ratio:1.5,z:0,opacity:1,rotation:0,scale:1,align:'left',fit:'contain',objectX:50,objectY:50,gap:8,padding:0,fontSize:17,color:'#f0e4d0',background:'transparent',borderColor:'#b5996c',radius:0,duration:300,transition:'none',hidden:false,overflow:'visible',direction:'column',cameraEnabled:false,cameraStartX:50,cameraStartY:50,cameraStartZoom:1,cameraEndX:50,cameraEndY:50,cameraEndZoom:1.25,cameraDuration:4,cameraEasing:'ease-in-out',panelSkin:'',optionNormal:'',optionHover:'',optionSelected:'',optionTextColor:'#22251f',optionHoverTextColor:'#102c28',optionMinHeight:44,fontFamily:'Georgia,serif',fontWeight:400,fontStyle:'normal',letterSpacing:0,lineHeight:1.55,textTransform:'none',textDecoration:'none',indent:0,paragraphGap:.6,columns:1,columnGap:24,capital:false,capitalSize:3,strokeWidth:0,strokeColor:'#181821',shadowColor:'#000000',shadowBlur:10,shadowOpacity:0,shadowX:0,shadowY:3,borderWidth:0,borderStyle:'solid',boxShadowColor:'#000000',boxShadowBlur:10,boxShadowOpacity:0,boxShadowX:0,boxShadowY:3,paperTexture:false,paperOpacity:65,paperBlend:'multiply',paperSize:100,ruleWidth:0,ruleColor:'#fff3df',ruleGap:10,ruleOpacity:100,edgeMask:'none',edgeSide:'bottom',edgeThickness:4,burnOpacity:100,burnSide:'paper',burnBlend:'multiply',optionGap:8,optionPadding:12,symbolSize:30,fadeTop:0,fadeBottom:0,optionWidth:100,optionAlign:'left',optionFontFamily:'Georgia,serif',optionFontSize:18,optionRotation:0,optionStagger:0,optionShadowOpacity:0,optionTint:'transparent',optionHoverTint:'transparent',optionSelectedTint:'transparent',blur:0,editorialPanel:false,panelTint:'transparent',panelOutlineColor:'#a79a8377',historyHeight:300,bottomAnchor:0,anchorY:'top'};
function locate(key,list=state.template.elements,parent=null){for(let i=0;i<list.length;i++){const item=list[i];if(item.id===key)return {item,list,i,parent};const child=item.children&&locate(key,item.children,item);if(child)return child}return null}
function all(list=state.template.elements){return list.flatMap(x=>[x,...all(x.children??[])])}
const active=()=>selected?locate(selected)?.item:state.template;
function visual(item=active(),view=scope){return {...defaults,...item?.layout?.base,...(view==='fold'?item?.layout?.desktop:{}),...(view==='base'?{}:item?.layout?.[view])}}
function status(text,error=false){$('saveStatus').textContent=text;$('saveStatus').classList.toggle('danger',error)}
function mark(){dirty=true;status('Cambios sin guardar · biblioteca local')}
function docFor(showPlaceholders=$('placeholders').checked){
 const p=samples.find(x=>x.id===scene),d=(state.template.id.startsWith('pocketdm.editorial.')&&state.template.id!=='pocketdm.editorial.universal'||all().some(x=>x.id==='eyebrow'||x.id==='city')?makeEditorial:make)(p,$('samples').checked&&p.id==='dialogue'?p.responses.accept:'');
 d.template=copy(state.template);d.assets={...renderAssets,...copy(state.assets)};d.composition={schemaVersion:1,id:'preview.'+scene,templateId:d.template.id,templateRevision:d.template.revision,overrides:{},assets:{}};
 d.content.bindings={...d.content.bindings,...state.previewBindings};
 if($('samples').checked)for(const x of all()){
  if(!x.binding||Object.hasOwn(d.content.bindings,x.binding))continue;
  if(x.type==='image')d.content.bindings[x.binding]=x.id==='title-art'?'cover':x.id==='panel-decoration'?'mountains':x.id==='character'?'galahad':'forest';
  if(x.type==='text')d.content.bindings[x.binding]='Texto de muestra';
 }
 if(showPlaceholders){const byType={BACKGROUND:'landscape',PC:'figure',NPC:'portrait',MONSTER:'figure',LOGO:'logo',TITLE:'logo',COSMETIC:'ornament',OBJECT:'square'};for(const x of all(d.template.elements)){if(x.type!=='image')continue;const shape=x.placeholder&&x.placeholder!=='auto'?x.placeholder:byType[x.contentType]??'landscape';const aid='placeholder-'+shape;d.assets[aid]={src:'/dm/libro/editorial/assets/placeholders/'+shape+'.svg',alt:'Placeholder '+(x.contentType??shape)};if(x.binding)d.content.bindings[x.binding]=aid;else x.value=aid}}
 return d;
}
function validate(){const d=docFor(false);resolvePage(d,'desktop');resolvePage(d,'mobile');resolvePage(d,'fold')}
function commit(fn,{refresh=true}={}){
 if(saving){status('Guardado en curso; no se aplicó el cambio.',true);return false}
 const old=copy(state);try{fn();validate()}catch(e){state=old;status(e.message,true);renderInspector();return false}
 past.push(old);if(past.length>80)past.shift();future=[];mark();render(refresh);return true
}
function undo(){if(!past.length)return;future.push(copy(state));state=past.pop();if(selected&&!locate(selected))selected=null;mark();render()}
function redo(){if(!future.length)return;past.push(copy(state));state=future.pop();if(selected&&!locate(selected))selected=null;mark();render()}
const viewports={desktop:[960,540],mobile:[390,844],fold:[800,666]};
const profiles={foldClosed:['mobile',344,882],s23:['mobile',360,780],iphone:['mobile',390,844],foldOpen:['fold',800,666],fhd:['desktop',1920,1080],'4k':['desktop',3840,2160],ultrawide:['desktop',3440,1440]};
let viewportTarget='desktop';
function syncViewport(){const [w,h]=viewports[viewportTarget];$('viewportWidth').value=w;$('viewportHeight').value=h}
function fit(){for(const b of boards){if(b.hidden)continue;const box=b.querySelector('.board'),inner=b.querySelector('.board-inner'),[width,height]=viewports[b.dataset.board];inner.style.width=width+'px';const scale=Math.min(1,box.clientWidth/width);inner.style.transform='scale('+scale+')';box.style.height=Math.ceil(Math.max(height,inner.offsetHeight)*scale)+'px';b.querySelector('figcaption span').textContent=b.dataset.board+' · '+width+' × '+height+' CSS';box.style.setProperty('--viewport-cut',Math.round(height*scale)+'px');}}
$('viewportProfile').onchange=()=>{const p=profiles[$('viewportProfile').value];if(!p)return;const [v,w,h]=p;viewports[v]=[w,h];viewportTarget=v;document.querySelector('[data-view="'+v+'"]').click();syncViewport();fit()};
for(const key of ['viewportWidth','viewportHeight'])$(key).onchange=()=>{const w=Number($('viewportWidth').value),h=Number($('viewportHeight').value);if(!Number.isInteger(w)||!Number.isInteger(h)||w<280||w>3840||h<300||h>2160){syncViewport();return}viewports[viewportTarget]=[w,h];$('viewportProfile').value='custom';fit()};

let raf=0;const ro=new ResizeObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(fit)});boards.forEach(b=>ro.observe(b));pages.forEach(p=>ro.observe(p));
function highlight(){for(const p of pages)for(const n of p.shadowRoot.querySelectorAll('[data-element-id]')){const on=n.dataset.elementId===selected;n.style.outline=on?'2px solid #8eb5ff':'';n.style.outlineOffset='-2px';n.querySelector(':scope > [data-resize]')?.remove();if(on&&tab==='design'&&n.dataset.position==='overlay'&&['image','group'].includes(n.dataset.kind)){const handle=el('span');handle.dataset.resize='true';handle.title='Redimensionar capa';handle.style.cssText='position:absolute;right:0;bottom:0;width:16px;height:16px;background:#8eb5ff;border:1px solid #fff;z-index:1000;cursor:nwse-resize;touch-action:none;';n.append(handle)}}}
function renderPreviews(){
 const p=samples.find(x=>x.id===scene),doc=docFor();
 for(const page of pages){
  page.replaceChildren();
  page.setAttribute('camera-preview',cameraMode);page.confirmPage(doc);
  for(const n of page.shadowRoot.querySelectorAll('[data-element-id]')){n.style.cursor=n.dataset.kind==='image'&&tab==='camera'?'grab':n.dataset.position==='overlay'?'move':'pointer';n.style.pointerEvents='auto'}
 }
 highlight();requestAnimationFrame(fit);
}
function renderLayers(){
 const root=$('layers');root.replaceChildren();
 function visit(items,depth){for(const x of items){
  const row=el('div','layer'+(selected===x.id?' active':'')+(visual(x).hidden?' dim':''));row.style.paddingLeft=(10+depth*15)+'px';row.dataset.layer=x.id;
  const eye=el('button','eye',visual(x).hidden?'○':'◉');eye.type='button';eye.title=(visual(x).hidden?'Mostrar ':'Ocultar ')+x.name;eye.setAttribute('aria-label',eye.title);eye.disabled=x.type==='interaction';eye.onclick=()=>commit(()=>{const a=locate(x.id).item;a.layout??={};a.layout[scope]??={};a.layout[scope].hidden=!visual(a).hidden});
  const name=el('button','name',symbols[x.type]+'  '+x.name);name.style.cssText='text-align:left;background:none;border:0;padding:2px';name.type='button';name.setAttribute('aria-pressed',String(selected===x.id));name.onclick=()=>select(x.id);
  row.append(eye,name,el('span','meta',names[x.type]));root.append(row);if(x.children)visit(x.children,depth+1)
 }}visit(state.template.elements,0);
 const f=locate(selected);$('rootLayer').setAttribute('aria-pressed',String(!selected));$('up').disabled=!f||!f.i;$('down').disabled=!f||f.i===f.list.length-1;$('deleteLayer').disabled=!f||f.item.type==='interaction';$('duplicateLayer').disabled=!f||f.item.type==='interaction';
}
function setTab(t){tab=t;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===t)));renderInspector();highlight()}
function select(key,view){selected=key;if(view){viewportTarget=view;syncViewport();scope=view;$('scope').value=view;boards.forEach(b=>b.classList.toggle('active',b.dataset.board===view))}if(tab==='camera'&&active()?.type!=='image')tab='design';renderLayers();renderInspector();highlight()}
const props=$('properties');
function field(parent,label,value,onChange,cfg={}){
 const l=el('label','field',label);let input;
 if(cfg.options){input=el('select');for(const x of cfg.options)input.append(Array.isArray(x)?opt(x[0],x[1]):opt(x));input.value=String(value??'')}
 else{input=el(cfg.multiline?'textarea':'input');if(!cfg.multiline)input.type=cfg.type??'text';if(input.type==='checkbox'){input.checked=!!value;input.style.width='auto'}else input.value=value??'';for(const k of ['min','max','step'])if(cfg[k]!==undefined)input[k]=cfg[k]}
 input.dataset.field=cfg.key??label;input.addEventListener('change',()=>{const v=input.type==='checkbox'?input.checked:input.type==='number'?Number(input.value):input.value;onChange(v)});l.append(input);parent.append(l);return input
}
const openGroups=new Map();
function group(parent,title,open=false){const d=el('details'),key=tab+'|'+(active()?.type??'root')+'|'+title;d.open=openGroups.get(key)??open;d.addEventListener('toggle',()=>{if(d.isConnected)openGroups.set(key,d.open)});d.append(el('summary','',title));parent.append(d);return d}
function vf(parent,label,key,cfg={}){
 const v=visual()[key];return field(parent,label,v,value=>{if(key.startsWith('cameraStart'))cameraMode='start';else if(key.startsWith('cameraEnd'))cameraMode='end';commit(()=>{const a=active();a.layout??={};a.layout[scope]??={};a.layout[scope][key]=value})},{...cfg,key})
}
const num=(min,max,step=1)=>({type:'number',min,max,step});
function pair(parent,a,b){const n=el('div','pair');parent.append(n);for(const [l,k,c] of [a,b])vf(n,l,k,c)}
function renderPanelSkin(parent,a,v){
 const panel=group(parent,'Marco y opciones · 9-slice',true);
 panel.append(el('p','muted','Las esquinas mantienen su tamaño; el centro y los bordes crecen con cada línea. Los resultados usan texto y SVG, no imágenes.'));
 const options=[['','Sin imagen · CSS'],...Object.entries(state.assets).filter(([,x])=>x.slice).map(([k,x])=>[k,x.alt||k])];
 for(const [key,label] of [['panelSkin','Fondo / marco del panel'],['optionNormal','Opción normal'],['optionHover','Opción hover / foco'],['optionSelected','Elección realizada']])vf(panel,label,key,{options});
 vf(panel,'Altura mínima de opción (px)','optionMinHeight',num(0,1000));
 pair(panel,['Color texto','optionTextColor',{}],['Color hover','optionHoverTextColor',{}]);
 const cutting=group(panel,'Ajustar cortes de un recurso');
 const skins=Object.entries(state.assets).filter(([,x])=>x.slice);let assetId=skins.some(([k])=>k===v.panelSkin)?v.panelSkin:skins[0]?.[0];
 if(skins.length){const selector=el('select');for(const [k,x] of skins)selector.append(opt(k,x.alt||k));selector.value=assetId;cutting.append(selector);const box=el('div');cutting.append(box);
 const show=()=>{assetId=selector.value;box.replaceChildren();const im=el('img','asset-preview');im.src=state.assets[assetId].src;im.alt='Previsualización del recurso';box.append(im);for(const [k,label] of [['top','Arriba (%)'],['right','Derecha (%)'],['bottom','Abajo (%)'],['left','Izquierda (%)'],['width','Borde visual (px)']])field(box,label,state.assets[assetId].slice[k],value=>commit(()=>state.assets[assetId].slice[k]=value),{...num(1,k==='width'?48:49),key:'slice-'+k});};selector.onchange=show;show()}
 const symbols=group(parent,'Símbolos de habilidad');symbols.append(el('p','muted','El símbolo se muestra antes de elegir, junto al nombre de la habilidad. Las celdas se asignan por código; si no hay imagen se usa un dado SVG.'));
 const skillIds=[...new Set(['perception','athletics',...Object.keys(a.skillSymbols??{})])];
 const images=[['','Dado SVG'],...Object.entries(state.assets).filter(([k,x])=>k.startsWith('ICON/')&&!x.slice).map(([k,x])=>[k,x.alt||k])];
 for(const k of skillIds)field(symbols,k,a.skillSymbols?.[k]??'',val=>commit(()=>{const item=active();item.skillSymbols??={};if(val)item.skillSymbols[k]=val;else delete item.skillSymbols[k]}),{options:images,key:'skill-symbol-'+k});
}

function colorField(parent,label,key){const row=el('div','pair');parent.append(row);const v=visual()[key]??'transparent';vf(row,label,key,{});field(row,'Selector',/^#[0-9a-f]{6}$/i.test(v)?v:'#000000',val=>commit(()=>{const a=active();a.layout??={};a.layout[scope]??={};a.layout[scope][key]=val}),{type:'color',key:key+'-picker'});const clear=el('button','','Sin color');clear.type='button';clear.onclick=()=>commit(()=>{const a=active();a.layout??={};a.layout[scope]??={};a.layout[scope][key]='transparent'});parent.append(clear)}
function renderFinish(parent,type,root){
 const appearance=group(parent,'Fondo, borde y sombra',true);
 colorField(appearance,'Color de fondo / transparent','background');
 colorField(appearance,'Color del borde','borderColor');
 pair(appearance,['Grosor del borde (px)','borderWidth',num(0,100,.5)],['Radio (px)','radius',num(0,1000)]);
 vf(appearance,'Tipo de borde','borderStyle',{options:['none','solid','dashed','dotted','double']});
 const shade=group(appearance,'Sombra del elemento');colorField(shade,'Color','boxShadowColor');pair(shade,['Opacidad %','boxShadowOpacity',num(0,100)],['Desenfoque','boxShadowBlur',num(0,200)]);pair(shade,['X','boxShadowX',num(-200,200)],['Y','boxShadowY',num(-200,200)]);
 const paper=group(parent,'Papel / acuarela');
 vf(paper,'Textura de papel','paperTexture',{type:'checkbox'});vf(paper,'Intensidad %','paperOpacity',num(0,100));vf(paper,'Escala de textura %','paperSize',num(10,1000));vf(paper,'Fusión','paperBlend',{options:['normal','multiply','screen','overlay','soft-light','hard-light','color-burn','color-dodge','luminosity']});
 if(root||type==='text'||type==='interaction'||type==='group'){
  const text=group(parent,'Tipografía y formato',true);
  vf(text,'Familia tipográfica','fontFamily',{});const fonts=el('select');for(const [v,l] of [['Georgia,serif','Georgia'],["'Germania One',Georgia,serif",'Germania One'],["'Almendra SC',Georgia,serif",'Almendra SC'],["'MedievalSharp',Georgia,serif",'MedievalSharp'],['Palatino Linotype,Palatino,Book Antiqua,serif','Palatino'],['Times New Roman,serif','Times New Roman'],['Arial,sans-serif','Arial'],['system-ui,sans-serif','Sistema']])fonts.append(opt(v,l));fonts.value=visual().fontFamily;fonts.onchange=()=>commit(()=>{const a=active();a.layout??={};a.layout[scope]??={};a.layout[scope].fontFamily=fonts.value});text.append(fonts);
  pair(text,['Tamaño (px)','fontSize',num(1,512)],['Peso','fontWeight',num(100,900,100)]);
  vf(text,'Estilo','fontStyle',{options:['normal','italic','oblique']});vf(text,'Alineación','align',{options:['left','center','right','justify']});colorField(text,'Tinta','color');
  pair(text,['Interlineado','lineHeight',num(.5,10,.05)],['Espaciado de letras (px)','letterSpacing',num(-20,100,.1)]);
  vf(text,'Mayúsculas','textTransform',{options:['none','uppercase','lowercase','capitalize']});vf(text,'Decoración','textDecoration',{options:['none','underline','line-through']});
  const paragraph=group(text,'Párrafos y capitular');pair(paragraph,['Sangría (em)','indent',num(0,20,.1)],['Separación (em)','paragraphGap',num(0,20,.1)]);pair(paragraph,['Columnas','columns',num(1,8)],['Espacio columnas','columnGap',num(0,300)]);vf(paragraph,'Letra capitular','capital',{type:'checkbox'});vf(paragraph,'Tamaño capitular','capitalSize',num(1,12,.1));
  const shadow=group(text,'Contorno y sombra de letras',true);colorField(shadow,'Color contorno','strokeColor');vf(shadow,'Grosor contorno (0 = ninguno)','strokeWidth',num(0,30,.1));colorField(shadow,'Color sombra','shadowColor');pair(shadow,['Opacidad %','shadowOpacity',num(0,100)],['Desenfoque','shadowBlur',num(0,200)]);pair(shadow,['X','shadowX',num(-200,200)],['Y','shadowY',num(-200,200)]);
  if(type==='text'){const rule=group(text,'Separador ornamental');vf(rule,'Ancho (0 = oculto)','ruleWidth',num(0,1000));colorField(rule,'Color','ruleColor');pair(rule,['Separación','ruleGap',num(0,100)],['Opacidad %','ruleOpacity',num(0,100)])}
 }
 if(type==='image'){
  vf(parent,'Desenfoque (px)','blur',num(0,30,.5));const fade=group(parent,'Fundido de imagen');pair(fade,['Superior %','fadeTop',num(0,49)],['Inferior %','fadeBottom',num(0,49)]);
  const edge=group(parent,'Contorno de papel / borde quemado',true);
  vf(edge,'Forma del borde','edgeMask',{options:[['none','Sin recorte'],['rasgado','Rasgado original'],['arco','Arco'],['rombo','Rombo']]});
  vf(edge,'Lado recortado','edgeSide',{options:[['bottom','Inferior'],['top','Superior'],['left','Izquierdo'],['right','Derecho']]});
  vf(edge,'Grosor del borde','edgeThickness',num(.1,40,.1));vf(edge,'Quemado % (0 = sin quemado)','burnOpacity',num(0,100));
  vf(edge,'Quemado sobre','burnSide',{options:[['paper','Papel'],['art','Imagen']]});vf(edge,'Modo de fusión','burnBlend',{options:['normal','multiply','screen','overlay','soft-light','hard-light','color-burn','color-dodge']});
 }
 if(type==='interaction'){const panel=group(parent,'Panel editorial',true);vf(panel,'Panel pintado e historial interno','editorialPanel',{type:'checkbox'});colorField(panel,'Tinte del panel','panelTint');colorField(panel,'Contorno de lápiz','panelOutlineColor');vf(panel,'Altura máxima del historial','historyHeight',num(80,1200));const g=group(parent,'Formato de opciones');pair(g,['Espacio','optionGap',num(0,100)],['Margen interior','optionPadding',num(0,100)]);vf(g,'Tamaño símbolo','symbolSize',num(8,200));pair(g,['Ancho %','optionWidth',num(1,100)],['Rotación','optionRotation',num(-30,30,.1)]);vf(g,'Alineación de opciones','optionAlign',{options:['left','center','right']});vf(g,'Escalonamiento (px)','optionStagger',num(-100,100));vf(g,'Fuente de opciones','optionFontFamily');vf(g,'Tamaño fuente','optionFontSize',num(1,512));vf(g,'Sombra %','optionShadowOpacity',num(0,100));colorField(g,'Tinte normal','optionTint');colorField(g,'Tinte hover','optionHoverTint');colorField(g,'Tinte seleccionado','optionSelectedTint');}
}

function renderInspector(){
 props.replaceChildren();const a=active();if(!a)return;
 const cameraTab=document.querySelector('[data-tab=camera]');cameraTab.hidden=a.type!=='image';if(cameraTab.hidden&&tab==='camera')tab='design';document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
 props.append(el('h3','',selected?a.name:'Página / '+state.template.name));
 props.append(el('p','muted',scope==='base'?'Comunes · se heredan en ambas vistas':scope==='fold'?'Excepciones · Fold abierto':scope==='mobile'?'Excepciones · móvil':'Excepciones · escritorio'));
 if(tab==='instructions'){
  field(props,'Instrucciones generales',a.instructions??'',v=>commit(()=>active().instructions=v),{multiline:true,key:'instructions'});
  const more=group(props,'Indicaciones por dispositivo');for(const v of ['desktop','mobile','fold'])field(more,v==='desktop'?'Escritorio':v==='fold'?'Fold abierto':'Móvil',a.viewInstructions?.[v]??'',t=>commit(()=>{const x=active();x.viewInstructions??={};x.viewInstructions[v]=t}),{multiline:true,key:'prompt-'+v});
  props.append(el('p','muted','Indicaciones de autoría para la IA. Nunca se ejecutan en el juego.'));return
 }
 if(tab==='content'){
  field(props,'Nombre',a.name,v=>commit(()=>active().name=v),{key:'name'});
  if(!selected){props.append(el('p','muted','ID: '+a.id+' · revisión '+a.revision));return}
  props.append(el('p','muted','ID: '+a.id));
    field(props,'Tipo de contenido',a.contentType??'',v=>commit(()=>{if(v)active().contentType=v;else delete active().contentType}),{options:[['','Sin clasificar'],...Object.keys(contentTypes)],key:'contentType'});
    field(props,'Tags (separados por coma)',(a.tags??[]).join(', '),v=>commit(()=>{active().tags=v.split(',').map(x=>x.trim()).filter(Boolean)}),{key:'tags'});
  if(['image','text','slot'].includes(a.type)){
   field(props,'Código de vinculación',a.binding??'',v=>commit(()=>{const x=active();if(v.trim()){x.binding=v.trim();delete x.value}else delete x.binding}),{key:'binding'});
   if(a.type==='image'){
    field(props,'Silueta de plantilla',a.placeholder??'auto',v=>commit(()=>active().placeholder=v),{options:['auto','landscape','square','portrait','figure','logo','ornament'],key:'placeholder'});
    const key=a.binding?state.previewBindings[a.binding]??docFor().content.bindings[a.binding]??'':a.value??'';
    field(props,a.binding?'Imagen de muestra (no cambia el módulo)':'Imagen fija',key,v=>commit(()=>{const x=active();if(x.binding){if(v)state.previewBindings[x.binding]=canonicalId(v);else delete state.previewBindings[x.binding]}else if(v)x.value=canonicalId(v);else delete x.value}),{options:[['','Automática / vacía'],...Object.keys({...renderAssets,...state.assets}).sort((a,b)=>a.localeCompare(b)).filter(k=>!a.contentType||!contentTypes[a.contentType]||k.startsWith(contentTypes[a.contentType]+'/')||k===key).map(k=>[k,k.includes('/')?k:(state.assets[k].alt||k)])],key:'asset'});
    if(({...renderAssets,...state.assets})[key]){const im=el('img','asset-preview');im.src=({...renderAssets,...state.assets})[key].src;im.alt=({...renderAssets,...state.assets})[key].alt;props.append(im)}
   }
   if(a.type==='text'){const raw=a.binding?state.previewBindings[a.binding]??docFor().content.bindings[a.binding]??'':a.value??'';field(props,a.binding?'Texto de muestra':'Texto fijo',Array.isArray(raw)?raw.join('\n\n'):raw,v=>commit(()=>{const x=active();if(x.binding){if(v)state.previewBindings[x.binding]=v;else delete state.previewBindings[x.binding]}else x.value=v}),{multiline:true,key:'text'});field(props,'Tipo de texto',a.role??'paragraph',v=>commit(()=>active().role=v),{options:[['heading','Título'],['paragraph','Párrafo'],['label','Etiqueta']],key:'role'})}
   if(a.type==='slot')field(props,'Código de ranura',a.slotName,v=>commit(()=>active().slotName=v),{key:'slot'});
   if(a.type!=='slot'){
    const adv=group(props,'Condición de visibilidad');field(adv,'Código',a.when?.binding??'',v=>commit(()=>{if(v.trim())active().when={binding:v.trim(),present:active().when?.present??true};else delete active().when}),{key:'condition'});
    if(a.when)field(adv,'Mostrar cuando el código',a.when.present?'present':'absent',v=>commit(()=>active().when.present=v==='present'),{options:[['present','Existe'],['absent','No existe']],key:'when'});
   }
  }else props.append(el('p','muted',a.type==='interaction'?'El módulo define las opciones. Aquí se diseña su presentación.':'Agrupa capas con un encuadre propio.'));
  return
 }
 if(tab==='camera'){
  props.append(el('p','muted','Movimiento de entrada: encuadre inicial → final. Elegí un encuadre, arrastrá la imagen en el lienzo para centrar el motivo y ajustá el zoom. El marco no se mueve.'));
  vf(props,'Animar cámara','cameraEnabled',{type:'checkbox'});
  if(visual().cameraEnabled){
    const mode=el('div','seg');for(const [m,label] of [['start','Inicio'],['end','Final'],['play','▶ Reproducir']]){const b=el('button','',label);b.setAttribute('aria-pressed',String(cameraMode===m));b.onclick=()=>{cameraMode=m==='play'?'end':m;for(const p of pages)p.previewCamera(m);renderInspector()};mode.append(b)}props.append(mode);
    for(const [name,prefix] of [['Encuadre inicial','cameraStart'],['Encuadre final','cameraEnd']]){
     const g=group(props,name,true);pair(g,['Centro X (%)',prefix+'X',num(0,100)],['Centro Y (%)',prefix+'Y',num(0,100)]);vf(g,'Zoom',prefix+'Zoom',num(1,5,.05))
    }
    vf(props,'Duración (segundos)','cameraDuration',num(.1,30,.1));vf(props,'Curva','cameraEasing',{options:[['linear','Lineal'],['ease-in','Acelerar'],['ease-out','Desacelerar'],['ease-in-out','Suave']]});
    const reset=el('button','','Restablecer paneo / zoom');reset.onclick=()=>commit(()=>{const x=active();x.layout??={};x.layout[scope]??={};for(const k of Object.keys(defaults).filter(k=>k.startsWith('camera')))x.layout[scope][k]=defaults[k];x.layout[scope].cameraEnabled=true});props.append(reset)
  }return
 }
 const type=a.type,v=visual(),root=!selected;
 if(type==='interaction')renderPanelSkin(props,a,v);
 if(!root&&type!=='interaction'&&locate(selected)?.parent)vf(props,'Colocación','position',{options:[['flow','En flujo'],['overlay','Capa libre']]});
 if(!root&&v.position==='overlay'){pair(props,['X (%)','x',num(-1000,1000)],['Y (%)','y',num(-1000,1000)]);pair(props,['Ancho (%)','width',num(.1,1000,.1)],['Alto (%)','height',num(.1,1000,.1)]);vf(props,'Profundidad','z',num(-100,100));vf(props,'Anclaje vertical','anchorY',{options:[['top','Superior (Y)'],['bottom','Inferior']]});if(v.anchorY==='bottom')vf(props,'Distancia inferior (%)','bottomAnchor',num(-100,100))}
 else if(!root)vf(props,'Ancho (%)','width',num(.1,1000,.1));
 if(type==='group'||type==='image')vf(props,'Proporción ancho / alto','ratio',num(.1,10,.05));
 if(type==='image'){vf(props,'Encuadre','fit',{options:[['contain','Encajar'],['cover','Rellenar'],['fill','Estirar']]});pair(props,['Encuadre X','objectX',num(0,100)],['Encuadre Y','objectY',num(0,100)])}
 pair(props,['Margen interior','padding',num(0,80)],['Separación','gap',num(0,80)]);
 renderFinish(props,type,root);
 const adv=group(props,'Transformación y apariencia');pair(adv,['Opacidad','opacity',num(0,1,.05)],['Escala','scale',num(.05,5,.05)]);vf(adv,'Rotación','rotation',num(-180,180));if(['group','interaction'].includes(type)){vf(adv,'Desbordamiento','overflow',{options:['visible','clip']});vf(adv,'Distribución','direction',{options:[['column','Vertical'],['row','Horizontal']]})}
 if(type==='image'){const g=group(props,'Transiciones');vf(g,'Transición entre recursos','transition',{options:[['none','Sin transición'],['fade','Fundido']]});vf(g,'Duración (ms)','duration',num(0,3000,50))}
 if(scope!=='base'){const b=el('button','','Restaurar valores comunes');b.onclick=()=>commit(()=>{if(active().layout)delete active().layout[scope]});props.append(b)}
}
function render(refresh=true){renderPreviews();renderLayers();if(refresh)renderInspector();$('undo').disabled=!past.length;$('redo').disabled=!future.length}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
$('scope').onchange=()=>{scope=$('scope').value;renderLayers();renderInspector()};
$('rootLayer').onclick=()=>select(null);
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{const v=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));boards.forEach(x=>x.hidden=v==='both'?x.dataset.board==='fold':x.dataset.board!==v);if(v!=='both'){viewportTarget=v;syncViewport();scope=v;$('scope').value=v;renderInspector()}requestAnimationFrame(fit)});
document.querySelectorAll('[data-edit-view]').forEach(b=>b.onclick=()=>select(selected,b.dataset.editView));
for(const p of samples)$('scene').append(opt(p.id,p.label));$('scene').value=scene;
$('scene').onchange=()=>{scene=$('scene').value;try{validate();renderPreviews()}catch(e){status(e.message,true)}};
$('placeholders').onchange=()=>renderPreviews();
$('samples').onchange=()=>{try{validate();renderPreviews()}catch(e){$('samples').checked=false;status(e.message,true)}};
document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{
 const type=b.dataset.add,k=id(),parent=locate(selected)?.item;
 if(commit(()=>{const nest=parent&&['group','interaction'].includes(parent.type),list=nest?(parent.children??=[]):state.template.elements;
 const layer={id:k,type,name:names[type]+' nueva',instructions:'',layout:{base:{position:nest&&type==='image'?'overlay':'flow',width:nest&&type==='image'?30:100}}};
 if(type==='image'){layer.value='BKG/snow_forest';if(nest)Object.assign(layer.layout.base,{x:20,y:20,height:40,z:6})}
 if(type==='text'){layer.value='Texto nuevo';layer.role='paragraph'}
 if(type==='group'){layer.children=[];layer.layout.base.ratio=1.5}
 if(type==='slot')layer.slotName='mechanics';list.push(layer)
 }))select(k)
});
function move(d){commit(()=>{const f=locate(selected);if(!f)return;const j=f.i+d;if(j<0||j>=f.list.length)return;const other=f.list[j];[f.list[f.i],f.list[j]]=[other,f.item];if(visual(f.item).position==='overlay'&&visual(other).position==='overlay'){const za=visual(f.item).z,zb=visual(other).z;for(const [a,z] of [[f.item,zb],[other,za]]){a.layout??={};a.layout[scope]??={};a.layout[scope].z=z}}})}
$('up').onclick=()=>move(-1);$('down').onclick=()=>move(1);
$('duplicateLayer').onclick=()=>{let k;if(commit(()=>{const f=locate(selected),d=copy(f.item);function renew(x){x.id=id();for(const c of x.children??[])renew(c)}renew(d);d.name+=' copia';k=d.id;f.list.splice(f.i+1,0,d)}))select(k)};
$('deleteLayer').onclick=()=>{const f=locate(selected);if(!f||f.item.type==='interaction')return;if(commit(()=>f.list.splice(f.i,1)))select(f.parent?.id??null)};
$('undo').onclick=undo;$('redo').onclick=redo;
document.addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select')||e.target.isContentEditable)return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)redo();else undo()}});
for(const page of pages){
 const root=page.shadowRoot;
 root.addEventListener('click',e=>{if(e.target.closest('button[data-choice-id]')){e.preventDefault();e.stopImmediatePropagation()}},true);
 root.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;const n=e.target.closest('[data-element-id]');if(!n)return;const key=n.dataset.elementId,view=page.getAttribute('preview-view');select(key,view);
  const resizing=!!e.target.closest('[data-resize]');const s=visual(active(),view),isCamera=tab==='camera'&&n.dataset.kind==='image'&&s.cameraEnabled;
  if((!isCamera&&n.dataset.position!=='overlay')||e.target.closest('button'))return;e.preventDefault();
  const prefix=cameraMode==='end'?'cameraEnd':'cameraStart',parent=isCamera?n.getBoundingClientRect():n.parentElement.getBoundingClientRect(),im=isCamera?n.querySelector('img'):null;
  if(isCamera&&(!im?.naturalWidth||!parent.width||!parent.height))return;
  if(isCamera)page.previewCamera(cameraMode);
  const pose=isCamera?{x:s[prefix+'X'],y:s[prefix+'Y'],zoom:s[prefix+'Zoom']}:{x:s.x,y:s.anchorY==='bottom'?(n.getBoundingClientRect().top-parent.top)/parent.height*100:s.y};
  drag={page,n,key,view,startX:e.clientX,startY:e.clientY,parent,x:pose.x,y:pose.y,lastX:pose.x,lastY:pose.y,pointer:e.pointerId,isCamera,prefix,zoom:pose.zoom,im,resizing,w:n.getBoundingClientRect().width/parent.width*100,h:n.getBoundingClientRect().height/parent.height*100,lastW:s.width,lastH:s.height};if(resizing){drag.lastW=drag.w;drag.lastH=drag.h;}n.setPointerCapture(e.pointerId)
 });
 root.addEventListener('pointermove',e=>{if(!drag||drag.page!==page||drag.pointer!==e.pointerId)return;const d=drag;
  if(d.resizing){const dw=100*(e.clientX-d.startX)/d.parent.width,dh=100*(e.clientY-d.startY)/d.parent.height;d.lastW=Math.max(.1,Math.min(1000,d.w+dw));d.lastH=Math.max(.1,Math.min(1000,$('lockAspect').checked?d.h*d.lastW/d.w:d.h+dh));d.n.style.width=d.lastW+'%';d.n.style.height=d.lastH+'%';}
  else if(d.isCamera){const ratio=d.im.naturalWidth/d.im.naturalHeight,target=d.n.clientWidth/d.n.clientHeight,old=cropRect(ratio,target,{x:d.x/100,y:d.y/100,zoom:d.zoom});d.lastX=Math.max(0,Math.min(100,Math.round(d.x-100*old.width*(e.clientX-d.startX)/d.parent.width)));d.lastY=Math.max(0,Math.min(100,Math.round(d.y-100*old.height*(e.clientY-d.startY)/d.parent.height)));const c=cropRect(ratio,target,{x:d.lastX/100,y:d.lastY/100,zoom:d.zoom});Object.assign(d.im.style,{width:100/c.width+'%',height:100/c.height+'%',left:-100*c.x/c.width+'%',top:-100*c.y/c.height+'%',objectFit:'fill'})}
  else{d.lastX=Math.max(-1000,Math.min(1000,Math.round(d.x+100*(e.clientX-d.startX)/d.parent.width)));d.lastY=Math.max(-1000,Math.min(1000,Math.round(d.y+100*(e.clientY-d.startY)/d.parent.height)));d.n.style.left=d.lastX+'%';d.n.style.bottom='auto';d.n.style.top=d.lastY+'%'}});
 root.addEventListener('pointerup',e=>{if(!drag||drag.page!==page||drag.pointer!==e.pointerId)return;const d=drag;drag=null;if(d.resizing?d.lastW===d.w&&d.lastH===d.h:d.lastX===d.x&&d.lastY===d.y)return;commit(()=>{const x=locate(d.key).item;x.layout??={};x.layout[d.view]??={};Object.assign(x.layout[d.view],d.resizing?{width:d.lastW,height:d.lastH}:d.isCamera?{[d.prefix+'X']:d.lastX,[d.prefix+'Y']:d.lastY}:{x:d.lastX,y:d.lastY,anchorY:'top'})})});
 root.addEventListener('pointercancel',()=>{if(drag?.page===page){drag=null;renderPreviews()}});
}
function refreshLibrary(){
 const design=$('design');design.replaceChildren(opt('builtin','Plantilla de referencia'),...editorialPresets.map(p=>opt(p.key,p.template.name)),...library.designs.map(d=>opt(d.id,d.name)));design.value=current;
 const list=current==='builtin'||editorialPresets.some(p=>p.key===current)?[{revision:1}]:library.designs.find(d=>d.id===current)?.versions??[];
 $('revision').replaceChildren(...list.slice().reverse().map(v=>opt(v.revision,'v'+v.revision)));$('revision').value=String(revision)
}
function canLeave(){return !saving&&(!dirty||confirm('Hay cambios sin guardar. ¿Descartarlos?'))}
function openDesign(key,rev=null){
 const d=library.designs.find(x=>x.id===key),v=d?.versions.find(x=>x.revision===rev)??d?.versions.at(-1);
 const preset=editorialPresets.find(p=>p.key===key);state=v?copy(v.data):initial(key);if(preset){scene=preset.scene;$('scene').value=scene}state.assets={...renderAssets,...state.assets};current=d?d.id:preset?key:'builtin';revision=v?.revision??1;selected=null;past=[];future=[];dirty=false;tab='design';refreshLibrary();render();status('Biblioteca local · versión '+revision)
}
$('design').onchange=()=>{const k=$('design').value;if(canLeave())openDesign(k);else refreshLibrary()};
$('revision').onchange=()=>{const v=Number($('revision').value);if(canLeave())openDesign(current,v);else refreshLibrary()};
async function persist(name=null,duplicate=false){
 if(saving)return;saving=true;$('save').disabled=true;
 try{
  validate();const next=copy(library);let d=next.designs.find(x=>x.id===current);
  if(!d||duplicate){const key='design-'+crypto.randomUUID().slice(0,8);d={id:key,name:name||state.template.name,versions:[]};next.designs.push(d)}
  const nextRev=(d.versions.at(-1)?.revision??0)+1,data=copy(state);data.template.id=d.id;data.template.name=name||data.template.name;data.template.revision=nextRev;
  d.name=data.template.name;d.versions.push({revision:nextRev,time:Date.now(),data});
  await writeLocal(storageKey,next);
  library=next;state=copy(data);current=d.id;revision=nextRev;dirty=false;past=[];future=[];refreshLibrary();render();status('Guardada v'+nextRev+' · solo en este navegador')
 }catch(e){status('No se guardó: '+e.message,true)}finally{saving=false;$('save').disabled=false}
}
function nameDialog(action){const dialog=$('nameDialog');$('nameTitle').textContent=action==='new'?'Nuevo diseño':'Duplicar diseño';$('designName').value=action==='new'?'':'Copia de '+state.template.name;dialog.showModal();dialog.onclose=()=>{if(dialog.returnValue!=='ok')return;const name=$('designName').value.trim();if(!name)return;if(action==='new'){if(!canLeave())return;state=initial();state.template.name=name;selected=null}persist(name,true)}}
$('newDesign').onclick=()=>nameDialog('new');$('duplicateDesign').onclick=()=>nameDialog('duplicate');$('save').onclick=()=>persist();
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
try{const saved=await readLocal(storageKey);if(saved&&Array.isArray(saved.designs))library=saved}catch(e){status('No se pudo abrir la biblioteca local',true)}
refreshLibrary();render();
