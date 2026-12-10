import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import * as ux from '../dist/ux.mjs';import {ViewHistory,siblingTaxa} from '../dist/navigation.mjs';import * as engine from '../dist/engine.mjs';import * as tree from '../dist/tree.mjs';import {remapCladeView,CLADE_SOURCE} from '../dist/clades.mjs';
const data=JSON.parse(fs.readFileSync('dist/data.json')),find=name=>data.nodes.find(n=>n.name===name),owl=find('Strigiformes'),eagleOwl=find('Bubo bubo');
const storage=globalThis.localStorage;globalThis.localStorage={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};assert.equal(ux.safeRead('x','fallback'),'fallback');assert.equal(ux.safeWrite('x','v'),false);assert.equal(ux.readStoredView(),null);
const memory=new Map();globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};ux.storeView({scope:'germany',open:[owl.id]});assert.equal(ux.readStoredView().scope,'germany');
const source=fs.readFileSync('dist/app.mjs','utf8').replace(/^import .*;\n/gm,'').split("document.addEventListener('pointerdown'")[0];
const listWindow={style:{},innerHTML:''},list={scrollTop:0,clientHeight:504,attrs:{},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},focus(){}};
const elements={'#tree-list-viewport':list,'#list-window':listWindow,'#search':{value:''}},doc={querySelector:s=>elements[s]||null,querySelectorAll:()=>[],getElementById:id=>listWindow.innerHTML.includes(`id="${id}"`)?{id}:null};
const calls=[],ctx=vm.createContext({...ux,...engine,...tree,ViewHistory,siblingTaxa,remapCladeView,CLADE_SOURCE,data,document:doc,matchMedia:()=>({matches:false}),structuredClone,setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:f=>{f();return 1;},cancelAnimationFrame(){},CSS:{escape:s=>s},history:{replaceState:(s,t,h)=>calls.push(['replace',s,h]),pushState:(s,t,h)=>calls.push(['push',s,h])},location:{hash:'',href:'https://example.test/'}});
vm.runInContext(source,ctx);vm.runInContext(`active=data;refreshIndex();graphMode='list';render=()=>{refreshIndex();tree();bindResults();};redrawResults=render;focusId=data.nodes.find(n=>n.name==='Strigiformes').id;selectedId=data.nodes.find(n=>n.name==='Bubo bubo').id;open=expandSubtree(idx,focusId);graphState={};tree();graphState.camera={x:42,y:-800,z:1};`,ctx);
const before=vm.runInContext('JSON.stringify(viewSnapshot())',ctx);vm.runInContext(`changeSearch('no-bird-zzzz');changeSearch('')`,ctx);const after=JSON.parse(vm.runInContext('JSON.stringify(viewSnapshot())',ctx));assert.equal(after.focusId,owl.id);assert.equal(after.selectedId,eagleOwl.id);assert.deepEqual(after.camera,{x:42,y:-800,z:1});assert.deepEqual(after.open,JSON.parse(before).open);
vm.runInContext(`applyOrders(new Set([data.nodes.find(n=>n.name==='Strigiformes').id]));`,ctx);assert.equal(vm.runInContext('focusId',ctx),owl.id);assert.equal(vm.runInContext('selectedId',ctx),eagleOwl.id);assert.equal(calls.at(-1)[0],'push');vm.runInContext('travelView(-1)',ctx);assert.equal(vm.runInContext('orderSelection',ctx),null);
vm.runInContext(`filterChange(()=>{scope='germany';subspeciesView=true;cladeView=true;filter='breeding';});`,ctx);assert.equal(vm.runInContext('focusId',ctx),owl.id);const shared=vm.runInContext('compactView()',ctx),parsed=ux.parseViewHash(ux.viewHash(shared));assert.equal(parsed.scope,'germany');assert.equal(parsed.filter,'breeding');assert.equal(parsed.subspeciesView,true);assert.equal(parsed.cladeView,true);vm.runInContext(`restoreSnapshot(${JSON.stringify(parsed)});`,ctx);assert.equal(vm.runInContext('scope',ctx),'germany');assert.equal(vm.runInContext('open.has(focusId)',ctx),true);assert.equal(ux.parseViewHash('#view=%bad'),null);
vm.runInContext(`restoreSnapshot({scope:'nonsense',focusId:{toString:{}},open:[null,{}],camera:{x:NaN,y:0,z:0}})`,ctx);assert.equal(vm.runInContext('scope',ctx),'global');assert.equal(vm.runInContext('focusId',ctx),vm.runInContext('idx.root.id',ctx));
vm.runInContext(`restoreSnapshot({scope:'global',focusId:idx.root.id,open:[idx.root.id],camera:{x:42,y:-800,z:1}})`,ctx);assert.equal(vm.runInContext('graphState.camera',ctx),null,'Old left-to-right camera must not hide the rotated tree');
vm.runInContext(`restoreSnapshot({scope:'global',focusId:idx.root.id,open:[idx.root.id],treeOrientation:'top-down',camera:{x:42,y:-800,z:1}})`,ctx);assert.equal(vm.runInContext('graphState.camera.x',ctx),42);
for(const [q,rank] of [['Parus','genus'],['Turdidae','family'],['Strigiformes','order']]){const idx=engine.index(data,'global','all',q);assert.equal(ux.searchTaxa(idx,q)[0].rank,rank);assert.ok(ux.searchTaxa(idx,q,rank).every(n=>n.rank===rank));}
assert.ok(engine.index(data,'global','all','Krahen').matches>0);assert.equal(ux.readableStatus('R3',true),'Brutvogel (R3)');assert.ok(ux.readableStatus('ZW').includes('Wintergast'));
vm.runInContext(`scope='germany';filter='all';subspeciesView=true;changeSearch('Turdus torquatus amicorum');`,ctx);assert.ok(vm.runInContext('tree()',ctx).includes('Das bedeutet keinen fehlenden Deutschlandnachweis'));assert.ok(vm.runInContext('tree()',ctx).includes('Weltweit suchen'));
// Mobile bottom overlay vs desktop side overlay: verify the actual camera calculation.
globalThis.document={activeElement:null,querySelector:()=>null};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.getComputedStyle=()=>({position:'absolute'});
const idx=engine.index(data),layout=tree.layoutTree(idx,owl.id,new Set([owl.id])),scene={innerHTML:'',setAttribute(){},querySelector(){return null;}};
for(const [width,overlay,expectedX,expectedY] of [[390,{left:10,right:380,top:350,bottom:600,width:370,height:250},195,177],[1000,{left:600,right:990,top:10,bottom:600,width:390,height:590},302,310]]){const host={getBoundingClientRect:()=>({left:0,top:0,width,height:620}),closest:()=>({querySelector:()=>({getBoundingClientRect:()=>overlay})}),querySelector:()=>null};const svg={parentElement:host,querySelector:()=>scene,setAttribute(){},addEventListener(){}};const state={camera:{x:0,y:0,z:1}},camera=tree.attachCamera(svg,layout,state,{options:{expanded:new Set([owl.id]),selectedId:owl.id,ranks:engine.RANKS,label:n=>n.name,num:String}});camera.center(owl.id);assert.equal(state.camera.x+layout.root.x+150,expectedX);assert.equal(state.camera.y+layout.root.y+90,expectedY);const stable={...state.camera};camera.ensureVisible(owl.id);assert.deepEqual(state.camera,stable);camera.destroy();}
// Modal utility: inert background, wrapping Tab and original focus/attributes restored.
const activeDoc=globalThis.document,background={tagName:'HEADER',inert:false},first={hidden:false,getClientRects:()=>[1],focus(){modalDoc.activeElement=this;}},last={hidden:false,getClientRects:()=>[1],focus(){modalDoc.activeElement=this;}},attrs=new Map(),handlers={};const layer={tagName:'SECTION',inert:false,parentElement:null,getAttribute:k=>attrs.get(k)??null,setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),querySelectorAll:()=>[first,last],addEventListener:(k,f)=>handlers[k]=f,removeEventListener:k=>delete handlers[k],contains:n=>[first,last].includes(n),focus(){}};const body={children:[background,layer]};layer.parentElement=body;const modalDoc={body,activeElement:null};globalThis.document=modalDoc;let returned=false;const cleanup=ux.trapLayer(layer,{restoreFocus:{focus(){returned=true;}}});assert.equal(background.inert,true);assert.equal(attrs.get('aria-modal'),'true');assert.equal(modalDoc.activeElement,first);modalDoc.activeElement=last;let prevented=false;handlers.keydown({key:'Tab',shiftKey:false,preventDefault(){prevented=true;}});assert.ok(prevented);assert.equal(modalDoc.activeElement,first);cleanup();assert.equal(background.inert,false);assert.equal(returned,true);assert.equal(attrs.has('aria-modal'),false);globalThis.document=activeDoc;globalThis.localStorage=storage;
console.log('PASS U01–U13/U20/U23: no-result search restoration, valid filter focus/history, storage fallback, country empty states, rank search, view-link/reload round trips, mobile/desktop camera geometry, status labels and modal focus lifecycle.');
// Order quick selection and the default-view action are exercised through their UI handlers.
const foundButton={},defaultButton={};elements['#default-view']=defaultButton;const oldQueryAll=doc.querySelectorAll;doc.querySelectorAll=s=>s==='[data-order-found]'?[foundButton]:[];
vm.runInContext(`query='';filter='all';scope='global';subspeciesView=false;cladeView=false;refreshIndex();orderPickerQuery='Strigiformes';bindOrderFilter();`,ctx);foundButton.onclick();assert.equal(vm.runInContext('selectedOrders().length',ctx),1);assert.equal(vm.runInContext('selectedOrders()[0].name',ctx),'Strigiformes');vm.runInContext(`scope='germany';bind();`,ctx);defaultButton.onclick();assert.equal(vm.runInContext('scope',ctx),'global');assert.equal(vm.runInContext('orderSelection',ctx),null);vm.runInContext('travelView(-1)',ctx);assert.equal(vm.runInContext('scope',ctx),'germany');doc.querySelectorAll=oldQueryAll;
// Card selection must not expand; the explicit port must not replace selection.
delete elements['#tree-list-viewport'];delete elements['#list-window'];const graphScene={innerHTML:'',setAttribute(){},querySelector:()=>({focus(){}})},graphHandlers={};
const graphHost={getBoundingClientRect:()=>({width:1000,height:620,left:0,top:0}),closest:()=>null,querySelector:()=>null};
const graphSvg={parentElement:graphHost,querySelector:s=>s==='#branch-scene'?graphScene:{focus(){}},setAttribute(){},addEventListener(k,f){(graphHandlers[k]??=[]).push(f);}};elements['#branch-canvas']=graphSvg;for(const key of ['zoom-in','zoom-out','mini-toggle','fit-tree','center-node','full-tree'])elements['#'+key]={attrs:{},setAttribute(k,v){this.attrs[k]=v;},textContent:'',focus(){}};
vm.runInContext(`query='';scope='global';filter='all';orderSelection=null;graphMode='branches';focusId=null;selectedId=null;graphState={};refreshIndex();open=new Set([focusId]);tree();bindResults();`,ctx);
// A pointer-induced canvas focus must leave the camera untouched; keyboard entry still reveals a node.
vm.runInContext(`graphState.camera.x=-900;graphState.camera.y=-500;`,ctx);
const pointerCamera=JSON.parse(vm.runInContext('JSON.stringify(graphState.camera)',ctx));
graphHandlers.pointerdown.at(-1)();graphHandlers.focus.at(-1)();
assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(graphState.camera)',ctx)),pointerCamera);
graphHandlers.pointerup.at(-1)();graphHandlers.focus.at(-1)();
assert.notDeepEqual(JSON.parse(vm.runInContext('JSON.stringify(graphState.camera)',ctx)),pointerCamera);
graphHandlers.pointerdown.at(-1)();graphHandlers.pointercancel.at(-1)();
const id=vm.runInContext('graphLayout.nodes[1].id',ctx),card={dataset:{nodeToggle:id}},port={dataset:{nodeExpand:id}};let click=graphHandlers.click.at(-1);click({target:{closest:s=>s==='[data-node-toggle]'?card:null}});assert.equal(vm.runInContext('selectedId',ctx),id);assert.equal(vm.runInContext(`open.has('${id}')`,ctx),false);click=graphHandlers.click.at(-1);click({target:{closest:s=>s==='[data-node-toggle]'?card:s==='[data-node-expand]'?port:null}});assert.equal(vm.runInContext(`open.has('${id}')`,ctx),true);assert.equal(vm.runInContext('selectedId',ctx),id);
console.log('PASS U07/U12/U13: separate card/port actions, found-order selection, default-view reset and undo.');
vm.runInContext(`scope='global';filter='all';subspeciesView=true;cladeView=false;query='';focusId=data.nodes.find(n=>n.name==='Turdus torquatus').id;selectedId=data.nodes.find(n=>n.name==='Turdus torquatus alpestris').id;refreshIndex();const html=detail();if(html.indexOf('occurrence-status')>html.indexOf('sibling-disclosure'))throw Error('Core evidence after sibling navigation');const trail=crumbs(idx.byid.get(selectedId));if(!trail.includes('crumb-ancestors')||!trail.includes('DE:')||!trail.includes('EN:'))throw Error('Missing compact multilingual path');if(!sourceStamp().includes('Statuslegende'))throw Error('Missing legend');stagedBaseline=active;staged={...active,dataset_revision:'review-22'};stagedDiff={added:[],removed:[],renamed:[],moved:[],labels:[],identityErrors:[],sourceChanged:false,germanyChanged:false};`,ctx);
const diffEl={innerHTML:''};elements['#diff']=diffEl;elements['#report-download']={};elements['#stage-preview']={};vm.runInContext('showDiff()',ctx);assert.ok(diffEl.innerHTML.includes('Aktualisierung der App-Daten'));assert.ok(diffEl.innerHTML.includes('review-22'));assert.ok(!diffEl.innerHTML.includes('2026 → 2026'));
const revisionBad={...data,dataset_revision:3};assert.ok(engine.validate(revisionBad).length);
console.log('PASS U16/U18/U21/U22: evidence before sibling disclosure, compact multilingual ancestors, status legend and same-taxonomy dataset revision.');
// Browser Back and layered Escape handlers are tested without a browser/network.
const events={},domEvents={};ctx.window={addEventListener:(k,f)=>events[k]=f};ctx.URLSearchParams=URLSearchParams;doc.addEventListener=(k,f)=>domEvents[k]=f;graphSvg.focus=()=>{};
const complete=fs.readFileSync('dist/app.mjs','utf8'),tail=complete.slice(complete.indexOf("document.addEventListener('pointerdown'"),complete.indexOf("try{const r=await fetch('./data.json')"));vm.runInContext(tail,ctx);events.popstate({state:{taxonomyView:parsed}});assert.equal(vm.runInContext('scope',ctx),'germany');assert.equal(vm.runInContext('filter',ctx),'breeding');
elements['#order-picker']={open:true};elements['#order-summary']={focus(){}};doc.body={classList:{remove(){},toggle(){}}};vm.runInContext(`pickerOpen=true;graphWide=false;selectedId=focusId;`,ctx);let escapePrevented=0;const escEvent={key:'Escape',preventDefault(){escapePrevented++;}};domEvents.keydown(escEvent);assert.equal(vm.runInContext('pickerOpen',ctx),false);assert.ok(vm.runInContext('selectedId',ctx));vm.runInContext('graphWide=true',ctx);domEvents.keydown(escEvent);assert.equal(vm.runInContext('selectedId',ctx),null);assert.equal(vm.runInContext('graphWide',ctx),true);domEvents.keydown(escEvent);assert.equal(vm.runInContext('graphWide',ctx),false);assert.equal(escapePrevented,3);assert.equal(elements['#full-tree'].attrs['aria-label'],'Große Baumansicht öffnen');assert.equal(elements['#full-tree'].textContent,'⛶');
console.log('PASS U11/U23: Browser Back restores filter view; Escape closes order popup, then details, then fullscreen.');
const historyMix=new ViewHistory();historyMix.remember({focusId:'A'});historyMix.push({focusId:'B'});const backKey=historyMix.currentKey;historyMix.push({focusId:'C'});historyMix.restore(backKey,{focusId:'B'});assert.equal(historyMix.travel(-1,{focusId:'B'}).focusId,'A');
console.log('PASS U10/U11: mixed browser and in-app Back retain the same history position.');
// The step navigator owns its focus/search/scroll, while full-tree geometry stays intact.
vm.runInContext(`query='';scope='global';filter='all';orderSelection=null;cladeView=false;subspeciesView=false;tab='tree';graphMode='branches';stepFocusId=null;selectedId=data.nodes.find(n=>n.name==='Turdus').id;focusId=data.nodes.find(n=>n.name==='Turdidae').id;refreshIndex();open=expandSubtree(idx,focusId);graphState={key:[scope,filter,focusId,cladeView,subspeciesView].join('|'),camera:{x:-222,y:-333,z:.75}};tree();redrawResults=()=>{refreshIndex();tree();};`,ctx);
const fullState=JSON.parse(vm.runInContext('JSON.stringify({focusId,open:[...open],camera:graphState.camera})',ctx));
vm.runInContext(`switchTreeView('step');`,ctx);assert.equal(vm.runInContext('stepRoot().name',ctx),'Turdus');
vm.runInContext(`stepQuery='Ringdrossel';`,ctx);assert.ok(vm.runInContext("stepChildren().some(n=>n.name==='Turdus torquatus')",ctx));
vm.runInContext(`stepQuery='Ring Ouzel';`,ctx);assert.equal(vm.runInContext('stepChildren().length',ctx),1);
vm.runInContext(`stepQuery='zz-no-taxa';`,ctx);assert.equal(vm.runInContext('stepChildren().length',ctx),0);
vm.runInContext(`stepQuery='';stepScroll=144;stepMainScroll=100;stepPickerOpen=true;const speciesId=data.nodes.find(n=>n.name==='Turdus torquatus').id;openStep(speciesId);`,ctx);
assert.equal(vm.runInContext('stepRoot().name',ctx),'Turdus');assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Turdus torquatus');
vm.runInContext(`switchTreeView('branches');`,ctx);assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify({focusId,open:[...open],camera:graphState.camera})',ctx)),fullState);
vm.runInContext(`switchTreeView('step');`,ctx);assert.equal(vm.runInContext('stepScroll',ctx),144);assert.equal(vm.runInContext('stepMainScroll',ctx),100);assert.equal(vm.runInContext('stepRoot().name',ctx),'Turdus');
vm.runInContext(`subspeciesView=true;refreshIndex();openStep(data.nodes.find(n=>n.name==='Turdus torquatus').id);`,ctx);assert.equal(vm.runInContext('stepRoot().name',ctx),'Turdus torquatus');assert.ok(vm.runInContext('stepChildren().every(n=>n.rank===\'subspecies\')',ctx));
const stepSnapshot=vm.runInContext('viewSnapshot()',ctx);vm.runInContext(`restoreSnapshot(${JSON.stringify(stepSnapshot)});`,ctx);assert.equal(vm.runInContext('graphMode',ctx),'step');assert.equal(vm.runInContext('stepRoot().name',ctx),'Turdus torquatus');
vm.runInContext(`stepFocusId=data.nodes.find(n=>n.name==='Turdus torquatus alpestris').id;subspeciesView=false;refreshIndex();`,ctx);assert.equal(vm.runInContext('stepRoot().name',ctx),'Turdus torquatus');
vm.runInContext(`scope='germany';filter='all';refreshIndex();stepFocusId=idx.root.id;`,ctx);assert.ok(vm.runInContext('stepChildren().every(n=>n.count>0)',ctx));
console.log('PASS: Step-view selection, trilingual search/empty state, leaf details, subspecies navigation/fallback, filtered children, persisted links and full-tree camera/expansion preservation.');
// Every re-entry follows the shared selection, including a different family/leaf.
vm.runInContext(`scope='global';filter='all';subspeciesView=false;refreshIndex();graphMode='branches';selectedId=data.nodes.find(n=>n.name==='Parus major').id;switchTreeView('step');`,ctx);
assert.equal(vm.runInContext('stepRoot().name',ctx),'Parus');
assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Parus major');
vm.runInContext(`openStep(idx.root.id);openStep(data.nodes.find(n=>n.name==='Strigiformes').id);switchTreeView('list');`,ctx);
assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Strigiformes');
assert.equal(vm.runInContext('listActiveId',ctx),owl.id);
assert.ok(vm.runInContext('graphLayout.positions.has(selectedId)',ctx));
vm.runInContext(`selectedId=data.nodes.find(n=>n.name==='Turdus merula').id;switchTreeView('step');`,ctx);assert.equal(vm.runInContext('stepRoot().name',ctx),'Turdus');
vm.runInContext(`openStep(data.nodes.find(n=>n.name==='Turdus torquatus').id);const persisted=JSON.stringify(viewSnapshot());restoreSnapshot(JSON.parse(persisted));switchTreeView('branches');`,ctx);
assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Turdus torquatus');assert.ok(vm.runInContext('graphLayout.positions.has(selectedId)',ctx));
console.log('PASS: Three-way taxon synchronization, repeated entry after changed selection, ancestor expansion, list position and navigation after reload.');
// View changes keep the taxon navigation history in the chosen presentation.
vm.runInContext(`scope='global';filter='all';query='';orderSelection=null;cladeView=false;subspeciesView=false;tab='tree';graphMode='step';focusId=idx.root.id;stepFocusId=idx.root.id;stepEntryId=idx.root.id;selectedId=null;open=new Set([focusId]);graphState={};viewHistory.entries=[];viewHistory.position=-1;rememberView();for(const name of ['Passeriformes','Paridae','Parus','Parus major'])openStep(data.nodes.find(n=>n.name===name).id);`,ctx);
const depth=vm.runInContext('viewHistory.entries.length',ctx);assert.equal(depth,5);
vm.runInContext(`switchTreeView('branches');travelView(-1);`,ctx);
assert.equal(vm.runInContext('graphMode',ctx),'branches');assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Parus');
vm.runInContext(`travelView(-1);`,ctx);assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Paridae');
vm.runInContext(`travelView(1);switchTreeView('list');travelView(-1);`,ctx);
assert.equal(vm.runInContext('graphMode',ctx),'list');assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Paridae');
assert.equal(vm.runInContext('viewHistory.entries.length',ctx),depth);
console.log('PASS: Back/forward traverses taxon levels without changing the chosen tree presentation.');
// Search-result navigation retains each of the three chosen presentations.
for(const mode of ['list','step','branches']){
 vm.runInContext(`scope='global';filter='all';orderSelection=null;subspeciesView=false;query='';graphMode='${mode}';refreshIndex();graphState={};graphCamera=null;revealTaxon(data.nodes.find(n=>n.name==='Turdus torquatus').id);`,ctx);
 assert.equal(vm.runInContext('graphMode',ctx),mode);assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Turdus torquatus');
 if(mode==='step')assert.equal(vm.runInContext('stepRoot().name',ctx),'Turdus');else assert.ok(vm.runInContext('graphLayout.positions.has(selectedId)',ctx));
}
console.log('PASS: Search-result navigation preserves full tree, list or step presentation.');
// Active restrictions can be understood/removed without opening the filter drawer.
elements['#search'].focus=()=>{};
vm.runInContext(`scope='germany';filter='breeding';query='Kohlmeise';searchRank='family';cladeView=false;subspeciesView=false;orderSelection=new Set([data.nodes.find(n=>n.name==='Passeriformes').id]);refreshIndex();`,ctx);
const restrictions=vm.runInContext('activeRestrictions()',ctx);
assert.ok(restrictions.includes('Bestand: Deutschland'));
assert.ok(restrictions.includes('Regelmäßige Brutvögel'));
assert.ok(restrictions.includes('Sperlingsvögel'));
assert.ok(restrictions.includes('Suchebene: Familie'));
assert.ok(vm.runInContext('contextSummary()',ctx).includes('0 Taxa gefunden'));
assert.ok(vm.runInContext('tree()',ctx).includes('In allen Ebenen suchen'));
assert.ok(vm.runInContext('tree()',ctx).includes('Status- und Ordnungsfilter aufheben'));
vm.runInContext(`removeRestriction('rank');`,ctx);
assert.equal(vm.runInContext('searchRank',ctx),'all');
assert.ok(vm.runInContext('searchTaxa(idx,query,searchRank).some(n=>n.name===\'Parus major\')',ctx));
vm.runInContext(`removeRestriction('status');`,ctx);
assert.equal(vm.runInContext('filter',ctx),'all');
assert.equal(vm.runInContext('scope',ctx),'germany');
assert.equal(vm.runInContext('query',ctx),'Kohlmeise');
vm.runInContext(`travelView(-1);`,ctx);
assert.equal(vm.runInContext('filter',ctx),'breeding');
vm.runInContext(`removeRestriction('scope');`,ctx);
assert.equal(vm.runInContext('scope',ctx),'global');
assert.equal(vm.runInContext('filter',ctx),'all');
assert.equal(vm.runInContext('orderSelection.size',ctx),1);
vm.runInContext(`removeRestriction('order:'+data.nodes.find(n=>n.name==='Passeriformes').id);`,ctx);
assert.equal(vm.runInContext('orderSelection.size',ctx),0);
assert.ok(vm.runInContext('activeRestrictions()',ctx).includes('0 Ordnungen ausgewählt'));
vm.runInContext(`removeRestriction('orders');searchRank='family';removeRestriction('query');`,ctx);
assert.equal(vm.runInContext('orderSelection',ctx),null);
assert.equal(vm.runInContext('searchRank',ctx),'all');
assert.equal(vm.runInContext('query',ctx),'');
assert.equal(vm.runInContext('activeRestrictions()',ctx),'');
assert.equal(engine.taxonCountLabel({rank:'species',count:1,subspeciesCount:1}),'1 Art · 1 Unterart');
console.log('PASS: Visible restrictions, exact ranked result count, targeted no-result recovery, independent removal with undo, empty order selection and search-rank reset.');
vm.runInContext(`searchRank='family';changeSearch('Kohlmeise');`,ctx);
assert.equal(vm.runInContext('searchRank',ctx),'all');
console.log('PASS: A fresh search starts on all taxonomic ranks.');
assert.equal(ux.parseViewHash(calls.at(-1)[2]).query,'Kohlmeise');
console.log('PASS: Search replaces the current URL state so reload keeps the current query.');
// Structural branch actions preserve the selected subtree and have an undo entry.
vm.runInContext(`scope='global';filter='all';query='';orderSelection=null;cladeView=false;subspeciesView=false;tab='tree';graphMode='branches';refreshIndex();focusId=idx.root.id;selectedId=data.nodes.find(n=>n.name==='Paridae').id;open=expandSubtree(idx,focusId);graphState={key:[scope,filter,focusId,cladeView,subspeciesView].join('|'),camera:{x:20,y:-100,z:.8}};graphCamera=null;redrawResults=()=>{refreshIndex();tree();};render=redrawResults;tree();`,ctx);
const allBranches=vm.runInContext('open.size',ctx);
vm.runInContext('closeOtherBranches()',ctx);
assert.equal(vm.runInContext("open.has(data.nodes.find(n=>n.name==='Parus').id)",ctx),true);
assert.equal(vm.runInContext("open.has(data.nodes.find(n=>n.name==='Turdus').id)",ctx),false);
assert.equal(vm.runInContext("open.has(data.nodes.find(n=>n.name==='Passeriformes').id)",ctx),true);
assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Paridae');
vm.runInContext('travelView(-1)',ctx);assert.equal(vm.runInContext('open.size',ctx),allBranches);
vm.runInContext("selectedId=data.nodes.find(n=>n.name==='Parus major').id;toggleBranch(data.nodes.find(n=>n.name==='Parus').id);",ctx);
assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Parus');
vm.runInContext('travelView(-1)',ctx);assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Parus major');
assert.ok(vm.runInContext('branchActions()',ctx).includes('Teilbaum erkunden'));
assert.ok(vm.runInContext('tree()',ctx).includes('Weitere Baumaktionen'));
console.log('PASS: Other-branch collapse retains subtree/ancestors and selection; collapse-to-parent and undo restore the full previous view.');
vm.runInContext("selectGraphTaxon(data.nodes.find(n=>n.name==='Parus cinereus').id)",ctx);
assert.equal(ux.parseViewHash(calls.at(-1)[2]).selectedId,find('Parus cinereus').id);
vm.runInContext('travelView(-1)',ctx);assert.equal(vm.runInContext('idx.byid.get(selectedId).name',ctx),'Parus major');
console.log('PASS: Card/keyboard selection updates the view link and supports returning to the previous selection.');
// Search details share a workspace; ranks remain discoverable without flooding simple queries.
vm.runInContext(`query='Kohlmeise';searchRank='all';scope='global';filter='all';orderSelection=null;subspeciesView=false;searchSubspeciesOpen=null;refreshIndex();selectedId=data.nodes.find(n=>n.name==='Parus major').id;`,ctx);
let searchMarkup=vm.runInContext('tree()',ctx);
assert.ok(searchMarkup.includes('class="search-workspace"'));
assert.ok(searchMarkup.includes('aria-label="Arten · 3"'));
assert.ok(searchMarkup.includes('aria-label="Gattungen · 1"'));
assert.match(searchMarkup, /id="search-subspecies" >\s*<summary>Unterarten · 40 anzeigen/);
assert.ok(searchMarkup.indexOf('Graukohlmeise')<searchMarkup.indexOf('id="search-subspecies"'));
vm.runInContext('searchSubspeciesOpen=true',ctx);
assert.match(vm.runInContext('tree()',ctx),/id="search-subspecies" open>/);
vm.runInContext("changeSearch('Parus major aphrodite');searchRank='subspecies';",ctx);
assert.ok(vm.runInContext('tree()',ctx).includes('Parus major aphrodite'));
assert.ok(!vm.runInContext('tree()',ctx).includes('id="search-subspecies"'));
// Mobile entry must not inherit a saved, expanded desktop jump list.
const desktopMedia=ctx.matchMedia;ctx.matchMedia=()=>({matches:true});
vm.runInContext(`query='';searchRank='all';graphMode='step';stepFocusId=data.nodes.find(n=>n.name==='Passeriformes').id;stepPickerOpen=true;stepPickerMobileOpen=false;refreshIndex();`,ctx);
const mobileStep=vm.runInContext('stepView()',ctx);
assert.match(mobileStep, /class="step-sidebar" ><summary>/);
assert.ok(mobileStep.indexOf('class="step-root"')<mobileStep.indexOf('class="step-sidebar"'));
assert.ok(mobileStep.indexOf('class="step-sidebar"')<mobileStep.indexOf('class="step-main"'));
vm.runInContext('branchActionsMobileOpen=false',ctx);
assert.ok(!vm.runInContext('branchActions()',ctx).includes(' open'));
vm.runInContext('branchActionsMobileOpen=true',ctx);
assert.ok(vm.runInContext('branchActions()',ctx).includes(' open'));
ctx.matchMedia=desktopMedia;
console.log('PASS: Grouped species/genus/subspecies search, explicit subspecies access, visible detail workspace and independent collapsed mobile navigation.');
