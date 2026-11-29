// Authored editorial series. Data only: same component, same authorized choices and checks.
import {assets,make,route} from './demo-design.mjs';
import {samples} from './demo-content.mjs';
const display="'Germania One',Georgia,serif",body='Palatino Linotype,Palatino,Georgia,serif';
const visual=(base,mobile={},desktop={},fold={})=>({base,mobile,desktop,fold});
const text=(id,name,binding,role,layout,instructions,extra={})=>({id,name,type:'text',binding,role,layout,instructions,contentType:role==='heading'?'TITLE':'PARAGRAPH',...extra});
const image=(id,name,binding,layout,instructions,extra={})=>({id,name,type:'image',binding,layout,instructions,contentType:'BACKGROUND',...extra});
const layer=(x,y,width,height,z,fit='cover',extra={})=>({position:'overlay',x,y,width,height,z,fit,...extra});
const stage=(children,ratio,mobileRatio,foldRatio,extra={})=>({id:'hero',type:'group',name:'Ilustración por capas',instructions:'Caja de posicionamiento transparente. Mantener la lectura de siluetas y el foco de la escena.',layout:visual({position:'flow',ratio,background:'transparent',radius:0,overflow:'visible',...extra},{ratio:mobileRatio},{},{ratio:foldRatio}),children});
const kicker=()=>text('eyebrow','Encabezado editorial','editorial.eyebrow','label',visual({fontFamily:'Arial,sans-serif',fontWeight:700,fontSize:12,letterSpacing:2,color:'#d69a65',padding:12,lineHeight:1.3},{fontSize:10,padding:12}),'Etiqueta contextual. No es parte de la narración.');
const heading=(extra={},mobile={})=>text('hero-title','Título','scene.title','heading',visual({fontFamily:display,fontWeight:400,fontSize:46,lineHeight:1.05,color:'#d69a65',background:'transparent',borderWidth:0,boxShadowOpacity:0,shadowOpacity:55,shadowBlur:8,shadowY:3,padding:18,ruleWidth:250,ruleColor:'#ac9b82',ruleGap:12,ruleOpacity:65,...extra},{fontSize:34,padding:15,...mobile}),'Título legible, sin rectángulo ni sombra de caja.');
const background=(extra={},mobile={},fold={})=>image('background','Fondo de localización','scene.background',visual(layer(0,0,100,100,0,'cover',{transition:'fade',duration:350,edgeMask:'rasgado',edgeSide:'bottom',edgeThickness:3,burnOpacity:0,...extra}),mobile,{},fold),'Preservar el motivo principal. El borde irregular integra ilustración y papel.',{placeholder:'landscape'});
const prose=(extra={},mobile={})=>text('narrative','Narración','scene.description','paragraph',visual({fontFamily:body,fontSize:20,lineHeight:1.55,padding:24,indent:1,paragraphGap:.9,capital:true,capitalSize:3.1,align:'justify',color:'#f2eadc',background:'transparent',...extra},{fontSize:18,padding:17,...mobile}),'Texto confirmado íntegro. No recortar, resumir ni crear sucesos.');
const slot=()=>({id:'mechanics',name:'Mecánica confirmada',type:'slot',slotName:'mechanics',binding:'scene.mechanics',instructions:'Componentes existentes cuando el host los proporcione.',layout:visual({background:'transparent',padding:0})});
const interaction=(extra={},mobile={})=>({id:'interaction',name:'Interacción · opciones flotantes',type:'interaction',contentType:'INTERACTION',skillSymbols:{perception:'ICON/perception',athletics:'ICON/dexterity'},instructions:'Mostrar exclusivamente opciones y resultados autorizados. Mantener 9-slice y altura según el texto.',layout:visual({background:'transparent',borderColor:'transparent',borderWidth:0,radius:0,panelSkin:'',padding:22,gap:12,fontFamily:body,fontSize:19,color:'#f2eadc',optionNormal:'UI/grunge_choice_normal',optionHover:'UI/grunge_choice_hover',optionSelected:'UI/grunge_choice_selected',optionTextColor:'#192129',optionHoverTextColor:'#102c28',optionMinHeight:48,optionPadding:12,optionGap:10,optionWidth:96,optionAlign:'center',optionFontFamily:display,optionFontSize:21,optionRotation:-.6,optionStagger:0,optionShadowOpacity:25,optionTint:'#d69161',optionHoverTint:'#eee0b9',optionSelectedTint:'#a9c4bd',overflow:'visible',...extra},{padding:17,fontSize:17,optionFontSize:19,...mobile})});
const base=(key,name,instructions,elements,layout={})=>({schemaVersion:1,id:'pocketdm.editorial.'+key,revision:1,name,instructions,viewInstructions:{mobile:'Composición vertical, texto y opciones de altura natural. Verificar Fold cerrado.',fold:'Aprovechar el ancho compacto sin perder legibilidad.',desktop:'Ilustración panorámica, jerarquía tipográfica y lectura confortable.'},layout:visual({background:'#191e23',color:'#f2eadc',fontFamily:body,paperTexture:true,paperOpacity:78,paperBlend:'soft-light',padding:0,gap:0,radius:0,overflow:'visible',...layout},{padding:0,gap:0}),elements});
const templates={
cover:base('cover','01 · Portada','Impacto cinematográfico: logo y título sobre cielo, asentamiento al pie. No mostrar cajas de interfaz.',[
 stage([
  image('background','Cielo','scene.background',visual(layer(0,0,100,100,0,'cover',{cameraEnabled:true,cameraStartX:50,cameraStartY:50,cameraStartZoom:1,cameraEndX:50,cameraEndY:48,cameraEndZoom:1.12,cameraDuration:5,fadeBottom:20})), 'Conservar el astro visible. El lienzo debe quedar cubierto.',{placeholder:'square'}),
  image('city','Bastión / horizonte','editorial.city',visual(layer(0,44,100,56,1,'cover',{fadeTop:30,edgeMask:'rasgado',edgeSide:'bottom',edgeThickness:3,burnOpacity:0})), 'Fundir el horizonte con el cielo y con el papel. No deformar la textura.',{placeholder:'landscape'}),
  image('title-art','Logo de campaña','scene.titleImage',visual(layer(7,3,86,26,3,'contain'),{y:4,height:20}), 'Logo transparente e independiente del título del capítulo.',{contentType:'LOGO',placeholder:'logo'}),
  heading({position:'overlay',x:4,y:29,width:92,z:4,padding:0,fontSize:48,align:'center',color:'#ffe0a6',shadowOpacity:90,ruleWidth:0},{fontSize:34,y:27,padding:0})
 ],1.85,.73,1.25),
 prose({capital:false,align:'center',indent:0,fontStyle:'italic',padding:18},{fontSize:17,padding:14}),
 interaction({optionWidth:75,optionRotation:0},{optionWidth:95})
],{paperOpacity:65}),
location:base('location','02 · Llegada / localización','Una estampa editorial de lugar. Encabezado y narrativa sobre el mismo papel.',[
 kicker(),heading(),stage([background()],2.05,1.18,1.6),prose(),slot(),interaction()
]),
dialogue:base('dialogue','03 · Conversación con NPC','Retrato fotorrealista recortado sobre una localización pictórica. El nombre y oficio aparecen antes del diálogo; decisiones y réplicas se leen en orden.',[
 kicker(),heading({fontSize:40},{fontSize:31}),
 stage([background({objectX:35,objectY:55}),image('character','NPC recortado','npc.portrait',visual(layer(44,-4,52,112,3,'contain'),{x:22,y:-1,width:78,height:105},{},{x:34,width:62}),'Usar transparencia real, mantener rostro, manos y oficio visibles.',{contentType:'NPC',placeholder:'figure'})],2.05,1.02,1.6),
 prose({capital:false,fontStyle:'italic',indent:0,padding:16},{padding:14,fontSize:17}),
 interaction({optionRotation:0,optionWidth:100,optionTint:'#d6c5a1',fontSize:20},{fontSize:18})
]),
exploration:base('exploration','04 · Exploración','Ilustración dominante, título integrado y opciones con símbolos de habilidad. El fondo no sustituye los hechos narrados.',[
 stage([background(),heading({position:'overlay',x:5,y:4,width:90,z:2,color:'#f6d9a8',fontSize:43,padding:0,ruleWidth:0,shadowOpacity:95},{fontSize:32,padding:0})],2.2,.92,1.6),
 kicker(),prose(),slot(),interaction({optionWidth:94,optionRotation:-1.4,optionStagger:2})
]),
check:base('check','05 · Chequeo y consecuencias','Priorizar el resultado confirmado, legible sobre papel. La tirada conserva su badge y desglose mecánico CSS/SVG.',[
 kicker(),heading({fontSize:39},{fontSize:30}),stage([background({objectY:65})],2.8,1.7,2.2),prose({capital:false,indent:0,padding:16},{padding:16}),interaction({optionRotation:0,optionWidth:100,fontSize:20},{fontSize:17}),slot()
],{background:'#20252a'}),
decision:base('decision','06 · Decisión crítica','Composición de tensión, foco en las alternativas reales. Todas las decisiones tienen el mismo peso visual; no sugerir que una es correcta.',[
 stage([background({objectY:40}),heading({position:'overlay',x:5,y:7,width:90,z:2,padding:0,ruleWidth:0,fontSize:45,color:'#f4d7a4',shadowOpacity:95},{fontSize:32,padding:0})],2.1,.95,1.5),
 kicker(),prose({capital:false,indent:0}),interaction({optionWidth:92,optionRotation:-1,optionStagger:4,optionGap:14},{optionWidth:95,optionStagger:1})
],{background:'#211e20'}),
combat:base('combat','07 · Encuentro y combate','Personajes en capas, sin inventar criatura o resultado. El historial de ataques y tiradas se muestra debajo; el motor sigue siendo la autoridad.',[
 kicker(),heading({fontSize:42},{fontSize:32}),stage([background({objectY:65}),image('player','Personaje jugador','editorial.pc',visual(layer(2,5,43,95,2,'contain'),{x:-3,width:60},{},{width:48}),'Silueta del personaje jugador; no imponer un arma que no tenga.',{contentType:'PC',placeholder:'figure'}),image('monster','Adversario (opcional)','editorial.monster',visual(layer(57,10,43,90,3,'contain'),{x:47,width:56}),'Solo usar criatura aprobada vinculada al encuentro.',{contentType:'MONSTER',placeholder:'figure'})],2.25,1.05,1.55),
 prose({capital:false,indent:0}),interaction({optionWidth:100,optionRotation:0,optionTint:'#bfa17b'}),slot()
],{background:'#211f20'}),
resolution:base('resolution','08 · Desenlace','Cierre contemplativo. Ilustración y texto de epílogo, sin inventar recompensas. Una sola salida autorizada.',[
 kicker(),heading({align:'center',ruleWidth:220}),stage([background()],2.15,1.08,1.5),prose({align:'center',indent:0,capital:false,fontStyle:'italic'}),interaction({optionRotation:0,optionWidth:70},{optionWidth:94})
])
};

const sharedTitle=heading({position:'overlay',x:4,y:77,anchorY:'bottom',bottomAnchor:15,width:92,z:8,padding:0,fontSize:39,lineHeight:1.08,color:'#f4dfbe',shadowOpacity:95,shadowBlur:8,shadowY:2,ruleWidth:0},{y:76,fontSize:28,padding:0});
const palette={cover:'#47423c',location:'#414a4a',dialogue:'#49423b',exploration:'#384a4d',check:'#414a47',decision:'#4b4241',combat:'#53383a',resolution:'#46453d'};
for(const [kind,t] of Object.entries(templates)){
 const hero=t.elements.find(x=>x.id==='hero'),oldPanel=t.elements.find(x=>x.type==='interaction');
 hero.children=hero.children.filter(x=>x.id!=='hero-title');
 const title=structuredClone(sharedTitle);
 if(kind==='cover'){delete title.layout.base.bottomAnchor;title.layout.base.anchorY='top';title.layout.base.y=29;title.layout.mobile.y=27;title.layout.base.align='center'}
 if(kind==='dialogue'){
  title.binding='editorial.npcName';title.layout.base.bottomAnchor=16;title.layout.base.y=78;title.layout.mobile.y=78;
  title.layout.base.fontSize=34;title.layout.mobile.fontSize=26;
  const bg=hero.children.find(x=>x.id==='background');bg.layout.base.blur=3;
  const npc=hero.children.find(x=>x.id==='character');Object.assign(npc.layout.base,{x:24,y:0,width:52,height:100});Object.assign(npc.layout.mobile,{x:10,y:0,width:80,height:100});Object.assign(npc.layout.fold,{x:19,width:62});
  const profession=text('npc-role','Oficio','editorial.npcRole','label',visual({position:'overlay',x:4,y:91,anchorY:'bottom',bottomAnchor:9,width:92,z:9,fontFamily:'Arial,sans-serif',fontSize:14,color:'#f0dfc6',shadowOpacity:95,shadowBlur:5,shadowY:1,padding:0},{fontSize:12,y:91}),'Oficio del NPC al pie de su retrato.');
  hero.children.push(profession);
 }
 if(kind!=='cover'){hero.layout.base.ratio=2.1;hero.layout.mobile.ratio=1.12;hero.layout.fold.ratio=1.6}
 hero.children.push(title);
 const panel=interaction({panelSkin:'UI/grunge_bar_1',panelTint:palette[kind],panelOutlineColor:'#a79a8377',editorialPanel:true,historyHeight:kind==='dialogue'?290:360,optionFontFamily:body,optionFontSize:18,optionWidth:100,optionRotation:0,optionStagger:0,optionShadowOpacity:0,optionTint:kind==='combat'?'#b77d71':'#c6b18b',optionHoverTint:'#ead9b8',optionSelectedTint:kind==='combat'?'#b77d71':'#b8c3ad',optionGap:7,optionPadding:10,padding:20},{padding:15,fontSize:17,optionFontSize:17,historyHeight:kind==='dialogue'?240:290});
 panel.instructions=oldPanel.instructions+' Panel editorial pintado, sin nombres repetidos, con historial desplazable.';
 t.elements=[kicker(),hero,...(kind==='dialogue'?[]:[prose({},{align:'left'})]),slot(),panel];
 t.layout.base.background='#242729';t.layout.base.paperOpacity=48;
}
const pageKinds={cover:'cover',location:'location',dialogue:'dialogue',exploration:'exploration',perception:'check',athletics:'check',decision:'decision',combat:'combat',victory:'resolution',detour:'resolution',return:'resolution'};
const labels={cover:'Stormkeep',location:'Stormkeep / Plaza',dialogue:'Stormkeep / Herrería',exploration:'Stormkeep / Bosque',perception:'Stormkeep / Bosque',athletics:'Stormkeep / Bosque / Zanja',decision:'Stormkeep / Bosque / Encrucijada',combat:'Stormkeep / Bosque',victory:'Stormkeep / Refugio',detour:'Stormkeep / Refugio',return:'Stormkeep / Plaza'};
const bg={cover:'BKG/orange_sky',location:'BKG/plaza',dialogue:'BKG/forja_interior',exploration:'BKG/snow_forest',perception:'BKG/night_forest',athletics:'BKG/snow_forest',decision:'BKG/night_forest',combat:'BKG/snow_forest',victory:'BKG/forja_interior',detour:'BKG/snow_forest',return:'BKG/plaza'};
export const editorialPresets=Object.entries(templates).map(([key,template])=>({key:'editorial-'+key,template,scene:Object.keys(pageKinds).find(id=>pageKinds[id]===key)}));
export function makeEditorial(p,response=''){
 const d=make(p,response),kind=pageKinds[p.id];if(!kind)throw Error('Tipo editorial desconocido: '+p.id);
 d.template=structuredClone(templates[kind]);
 d.composition={schemaVersion:1,id:'editorial.farol.'+p.id,templateId:d.template.id,templateRevision:d.template.revision,overrides:{},assets:{}};
 Object.assign(d.content.bindings,{'scene.background':bg[p.id],'editorial.eyebrow':labels[p.id],'editorial.city':'BKG/stormkeep','editorial.pc':'PC/galahad'});
 if(kind==='cover')d.content.bindings['scene.titleImage']='LOGO/stormkeep';
 if(kind==='dialogue'){d.content.bindings['npc.portrait']='NPC/blacksmith';d.content.bindings['editorial.npcName']=p.speaker;d.content.bindings['editorial.npcRole']=p.speakerRole;d.content.interaction.title='';d.content.interaction.subtitle='';d.content.interaction.history.unshift({id:'dialogue-intro',kind:'narration',text:p.text.join(' ')});}
 if(kind==='check'){const c=d.content.interaction.history.find(h=>h.kind==='check')?.check;if(c?.source==='demo'){c.breakdown={baseDifficulty:'hard',conditions:[{source:'task',grade:'hard',reason:c.reason}],rule:'task-only'};c.formula=c.base+' × 2/3 (redondeo de demo) → '+c.target}}
 if(kind!=='dialogue')d.content.interaction.title=d.content.interaction.options.length>1&&!d.content.interaction.terminal?'¿Qué hacés?':'';
 return d;
}
export {route,samples};
