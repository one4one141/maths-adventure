(() => {
"use strict";
const $ = (id) => document.getElementById(id);
const STORE = "mathsAdventure.v1";
const todayKey = () => new Date().toLocaleDateString("en-CA");
const defaultState = {age:"7-11",days:{},settings:{softMode:false,largeText:false,reduceMotion:false,readAloud:false,soundEffects:false},world:Array(100).fill(""),adventure:{gems:0,unlocked:["meadow"],completedQuests:[],collected:{},player:{x:0,y:0},resources:[]}};
let state = loadState(), activeDate = todayKey(), monthCursor = new Date(), currentIndex = 0, currentQuestion = null, selectedAnswer = null, chosenBlock = "grass", deferredInstall = null, swRegistration = null, updateInProgress = false, demoSteps = [], demoIndex = 0;
const bands = {
 "4-7": {name:"Little Explorers",topics:["Counting","Number bonds","Adding","Shapes","Patterns","Comparing","Taking away","Measures"],max:10},
 "7-11": {name:"World Builders",topics:["Addition","Subtraction","Multiplication","Division","Fractions","Decimals","Measures","Geometry","Time","Money"],max:100},
 "11-14": {name:"Quest Makers",topics:["Integers","Fractions","Decimals","Percentages","Ratio","Algebra","Area","Angles","Probability","Statistics"],max:500},
 "14-16": {name:"Master Builders",topics:["Percentages","Ratio","Algebra","Equations","Geometry","Pythagoras","Graphs","Probability","Statistics","Proportion"],max:1000},
 "16+": {name:"Expert Explorers",topics:["Percentages","Compound change","Algebra","Quadratics","Graphs","Trigonometry","Statistics","Probability","Proportion","Finance"],max:2000}
};
function loadState(){try{const saved=JSON.parse(localStorage.getItem(STORE)||"{}");const merged={...defaultState,...saved};merged.world=Array.isArray(saved.world)?[...saved.world.slice(0,100),...Array(Math.max(0,100-saved.world.length)).fill("")]:Array(100).fill("");merged.adventure={...defaultState.adventure,...(saved.adventure||{})};merged.adventure.unlocked=Array.isArray(merged.adventure.unlocked)?merged.adventure.unlocked:["meadow"];merged.adventure.completedQuests=Array.isArray(merged.adventure.completedQuests)?merged.adventure.completedQuests:[];merged.adventure.collected=merged.adventure.collected&&typeof merged.adventure.collected==="object"?merged.adventure.collected:{};merged.adventure.player=merged.adventure.player||{x:0,y:0};merged.adventure.resources=Array.isArray(merged.adventure.resources)?merged.adventure.resources:[];return merged;}catch{return structuredClone(defaultState);}}
function save(){localStorage.setItem(STORE,JSON.stringify(state));}
function dayData(date=activeDate){if(!state.days[date])state.days[date]={done:[],attempts:{},hints:[],unlocked:false};return state.days[date];}
function hashDate(date){return [...date].reduce((a,c)=>a+c.charCodeAt(0),0);}
function rng(seed){let x=seed>>>0;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;};}
function int(r,min,max){return Math.floor(r()*(max-min+1))+min;}
function fmt(n){return Number.isInteger(n)?String(n):String(Number(n.toFixed(2)));}
function makeQuestion(index,date=activeDate){
 const band=bands[state.age], random=rng(hashDate(date)*31+index*97+state.age.length*13), topic=band.topics[index%band.topics.length], age=state.age;
 let a,b,answer,prompt,hint,explain,visual="",options=null,type="NUMBER";
 const add=(x,y)=>({prompt:`You have ${x} blocks and find ${y} more. How many blocks do you have altogether?`,answer:x+y,hint:`Start at ${x}, then count on ${y} more: ${Array.from({length:y},(_,i)=>x+i+1).join(", ")}.`,explain:`Addition means putting amounts together. ${x} + ${y} = ${x+y}.`,visual:`${Array.from({length:Math.min(x,12)},()=>'<i class="visual-block"></i>').join("")}<b>+</b>${Array.from({length:Math.min(y,12)},()=>'<i class="visual-block green"></i>').join("")}`});
 const sub=(x,y)=>({prompt:`A chest has ${x} gems. You use ${y}. How many are left?`,answer:x-y,hint:`Start with ${x} and count backwards ${y} steps.`,explain:`Subtraction means finding the difference. ${x} − ${y} = ${x-y}.`,visual:`${Array.from({length:Math.min(x,16)},(_,i)=>`<i class="visual-block ${i>=x-y?'blue':''}">${i>=x-y?'×':''}</i>`).join("")}`});
 let q;
 if(age==="4-7"){
   const mode=index%8;
   if(mode===0){a=int(random,1,8);q={prompt:`Count the blocks. How many can you see?`,answer:a,hint:"Touch each block once as you count: 1, 2, 3…",explain:`There are ${a} blocks. Count each one once.`,visual:Array.from({length:a},()=>'<i class="visual-block"></i>').join("")};}
   else if(mode===1){a=int(random,1,5);b=int(random,1,5);q=add(a,b);}
   else if(mode===2){a=int(random,3,10);b=int(random,1,a);q=sub(a,b);}
   else if(mode===3){const shapes=[["circle","A circle has no corners. Is it round?", "Yes"],["square","A square has four equal sides. Is that right?","Yes"],["triangle","A triangle has three sides. Is that right?","Yes"]];let s=shapes[int(random,0,2)];q={prompt:s[1],answer:s[2],options:["Yes","No"],hint:"Think about the shape's sides and corners.",explain:s[1]};}
   else if(mode===4){a=int(random,1,5);q={prompt:`Which number comes after ${a}?`,answer:a+1,options:[a,a+1,a+2].map(String),hint:"Count one more: ${a}…".replace("${a}",a),explain:`The number after ${a} is ${a+1}.`};}
   else if(mode===5){a=int(random,1,9);b=int(random,1,9);q={prompt:`Which group has more: ${a} blocks or ${b} blocks?`,answer:a===b?"Same":a>b?String(a):String(b),options:[String(a),String(b),"Same"],hint:"Count both groups, then compare.",explain:`${a} ${a===b?"is the same as":a>b?"is more than":"is less than"} ${b}.`};}
   else if(mode===6){a=int(random,1,5);q={prompt:`You have ${a} toy cars. How many wheels do they have altogether?`,answer:a*4,hint:"Each car has 4 wheels. Add 4 for each car.",explain:`${a} groups of 4 wheels = ${a*4} wheels.`};}
   else{q={prompt:"A pattern goes red, blue, red, blue… What comes next?",answer:"Red",options:["Red","Blue","Green"],hint:"Look at the colours that repeat.",explain:"The pattern repeats red, then blue. So red comes next."};}
 } else if(age==="7-11"){
   const mode=index%10;
   if(mode===0){a=int(random,12,89);b=int(random,10,99);q=add(a,b);}
   else if(mode===1){a=int(random,40,150);b=int(random,10,a);q=sub(a,b);}
   else if(mode===2){a=int(random,2,12);b=int(random,2,10);q={prompt:`There are ${a} rows with ${b} blocks in each row. How many blocks altogether?`,answer:a*b,hint:`Count in ${b}s, ${a} times.`,explain:`Multiplication is repeated addition: ${Array(a).fill(b).join(" + ")} = ${a*b}.`};}
   else if(mode===3){b=int(random,2,10);a=b*int(random,2,12);q={prompt:`Share ${a} blocks equally into ${b} groups. How many in each group?`,answer:a/b,hint:`Think: what number multiplied by ${b} makes ${a}?`,explain:`${a} ÷ ${b} = ${a/b}.`};}
   else if(mode===4){a=int(random,2,8);q={prompt:`What is one half of ${a*2}?`,answer:a,hint:"One half means split into two equal groups.",explain:`Half of ${a*2} is ${a}, because ${a} + ${a} = ${a*2}.`};}
   else if(mode===5){a=int(random,1,9);q={prompt:`A potion costs £${a}. You pay with £10. How much change should you get?`,answer:10-a,hint:`Count up from £${a} to £10.`,explain:`£10 − £${a} = £${10-a}.`};}
   else if(mode===6){a=int(random,2,9);b=int(random,2,9);q={prompt:`A rectangle is ${a} cm long and ${b} cm wide. What is its area?`,answer:a*b,hint:"Area is length multiplied by width.",explain:`Area = ${a} × ${b} = ${a*b} cm².`};}
   else if(mode===7){a=int(random,2,12);q={prompt:`What is ${a} × ${int(random,2,12)}?`,answer:null,hint:"Try counting in equal groups.",explain:"Multiplication is a quick way to add equal groups."};b=int(random,2,12);q.answer=a*b;q.prompt=`What is ${a} × ${b}?`;q.explain=`${a} groups of ${b} make ${a*b}.`;}
   else if(mode===8){a=int(random,1,12);q={prompt:`A film starts at 3:00 and lasts ${a*5} minutes. How many minutes is that?`,answer:a*5,hint:"There are 60 minutes in one hour. Count in fives.",explain:`${a} × 5 = ${a*5} minutes.`};}
   else{a=int(random,2,9);q={prompt:`A fair spinner has ${a} equal sections. What fraction is one section?`,answer:`1/${a}`,options:[`1/${a}`,`1/${a+1}`,`${a}/1`],hint:"One section out of the total number of equal sections.",explain:`One of ${a} equal parts is 1/${a}.`};}
 } else {
   const mode=index%10;
   if(mode===0){a=int(random,20,180);b=int(random,5,80);q=add(a,b);}
   else if(mode===1){a=int(random,100,400);b=int(random,10,90);q=sub(a,b);}
   else if(mode===2){a=int(random,2,9);b=int(random,2,9);q={prompt:`Calculate ${a} × ${b}.`,answer:a*b,hint:`Break ${b} into ${Math.floor(b/2)} + ${b-Math.floor(b/2)} and multiply each part.`,explain:`${a} × ${b} = ${a*b}.`};}
   else if(mode===3){a=int(random,2,12);b=int(random,2,12);q={prompt:`What is ${a*b} ÷ ${a}?`,answer:b,hint:`Use the inverse multiplication fact.`,explain:`Because ${a} × ${b} = ${a*b}, ${a*b} ÷ ${a} = ${b}.`};}
   else if(mode===4){a=int(random,2,9);b=int(random,2,9);q={prompt:`A price of £${a*10} is reduced by ${b*5}%. What is the reduction in pounds?`,answer:a*10*b*5/100,hint:`Find 10% first, then use that to work out the percentage you need.`,explain:`${b*5}% of £${a*10} = £${fmt(a*10*b*5/100)}.`};}
   else if(mode===5){a=int(random,2,9);b=int(random,2,9);q={prompt:`Solve this: x + ${a} = ${a+b}. What is x?`,answer:b,hint:`Undo the +${a} by subtracting ${a} from both sides.`,explain:`x = ${a+b} − ${a} = ${b}.`};}
   else if(mode===6){a=int(random,3,12);b=int(random,3,12);q={prompt:`A rectangle is ${a} cm by ${b} cm. What is its area in cm²?`,answer:a*b,hint:"Multiply length by width.",explain:`Area = ${a} × ${b} = ${a*b} cm².`};}
   else if(mode===7){a=int(random,3,12);q={prompt:`An angle on a straight line is ${a*10}°. What is the other angle?`,answer:180-a*10,hint:"Angles on a straight line add up to 180°.",explain:`180° − ${a*10}° = ${180-a*10}°.`};}
   else if(mode===8){a=int(random,2,9);b=int(random,2,9);q={prompt:`A bag has ${a} red and ${b} blue counters. What is the probability of picking a red counter?`,answer:`${a}/${a+b}`,options:[`${a}/${a+b}`,`${b}/${a+b}`,`1/${a+b}`],hint:"Red counters ÷ all counters.",explain:`There are ${a} red out of ${a+b} counters, so the probability is ${a}/${a+b}.`};}
   else{a=int(random,2,8);b=int(random,2,8);q={prompt:`A recipe uses ${a} cups of flour for ${b} cakes. How many cups are needed for ${b*2} cakes?`,answer:a*2,hint:"Double the number of cakes, so double the ingredients.",explain:`${a} × 2 = ${a*2} cups.`};}
 }
 q=q||{prompt:"Take a breath and try this number challenge.",answer:1,hint:"Start with one small step.",explain:"Every maths idea can be broken into smaller steps."};
 if(q.answer===null)q.answer=0;
 q.topic=topic;q.icon=({Counting:"🔢",Addition:"➕",Subtraction:"➖",Multiplication:"✖️",Division:"➗",Fractions:"🍕",Decimals:"🔹",Geometry:"📐",Money:"🪙",Algebra:"🧩",Shapes:"🔷",Patterns:"🟩",Integers:"➖",Percentages:"💯",Ratio:"⚖️",Probability:"🎲",Statistics:"📊",Finance:"💷"}[topic]||"🧱");
 return q;
}
function dayProgress(date=activeDate){return dayData(date).done.length;}
function renderDashboard(){
 const n=dayProgress();$("progressCount").textContent=n;$("progressBar").style.width=(n/20*100)+"%";
 $("progressMessage").textContent=n===20?"Amazing work! Your bonus world is ready.":n?`${n} little steps completed. You're doing brilliantly.`:"Every step counts. Let's begin!";
 $("levelTag").textContent="Level "+(Math.floor(Object.values(state.days).reduce((s,d)=>s+(d.done?.length||0),0)/20)+1);
 const unlocked=dayData().unlocked||n===20;$("rewardLock").innerHTML=unlocked?'<span>🎉</span><b>Block Builder unlocked!</b><small>Your bonus world is ready</small>':"<span>🔒</span><b>Hidden game</b><small>Complete today’s adventure to unlock</small>";
 $("ageSelect").value=state.age;renderCalendar();
}
function renderCalendar(){
 const y=monthCursor.getFullYear(),m=monthCursor.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
 $("monthLabel").textContent=monthCursor.toLocaleDateString(undefined,{month:"long",year:"numeric"});
 const grid=$("calendarGrid");grid.innerHTML="";
 ["S","M","T","W","T","F","S"].forEach(d=>{const el=document.createElement("div");el.className="calendar-day-label";el.textContent=d;grid.append(el);});
 for(let i=0;i<first;i++){const e=document.createElement("div");grid.append(e);}
 for(let d=1;d<=days;d++){const date=`${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`,data=state.days[date],btn=document.createElement("button");btn.className="calendar-day";btn.textContent=d;
 if(date===todayKey())btn.classList.add("today");if(data?.done?.length===20)btn.classList.add("done");else if(data?.done?.length)btn.classList.add("started");if(date===activeDate)btn.classList.add("selected");
 btn.setAttribute("aria-label",`${d} ${monthCursor.toLocaleDateString(undefined,{month:"long"})}${data?.done?.length===20?", completed":""}`);
 btn.addEventListener("click",()=>{activeDate=date;renderDashboard();startActivity();});grid.append(btn);}
}
function visualForQuestion(q){
 if(q.visual)return q.visual;
 const p=q.prompt,nums=[...p.matchAll(/\d+(?:\.\d+)?/g)].map(m=>Number(m[0]));
 const tile=(n,kind="grass")=>Array.from({length:Math.min(n,36)},(_,i)=>'<i class="visual-block '+kind+'">'+(kind==="blue"?"•":"")+'</i>').join("");
 const card=(emoji,label,value)=>'<div class="visual-card"><span class="visual-emoji">'+emoji+'</span><small>'+label+'</small><strong>'+value+'</strong></div>';
 let html="";
 let m;
 if((m=p.match(/(\d+) rows with (\d+) blocks/i))){
  const rows=+m[1],cols=+m[2];html='<div class="visual-caption">Build equal rows</div><div class="visual-array">'+Array.from({length:rows},()=>'<div class="visual-row">'+tile(cols)+'</div>').join("")+'</div><div class="visual-equation">'+rows+' rows × '+cols+' blocks</div>';
 }else if((m=p.match(/Share (\d+) blocks equally into (\d+) groups/i))){
  const total=+m[1],groups=+m[2],each=Math.floor(total/groups);html='<div class="visual-caption">Share the blocks equally</div><div class="visual-groups">'+Array.from({length:groups},()=>'<div class="visual-group">'+tile(each,"blue")+'</div>').join("")+'</div><div class="visual-equation">'+total+' blocks ÷ '+groups+' groups</div>';
 }else if((m=p.match(/half of (\d+)/i))){
  const total=+m[1],half=total/2;html='<div class="visual-caption">Split into two equal parts</div><div class="visual-halves"><div>'+tile(half)+'</div><div>'+tile(half,"blue")+'</div></div><div class="visual-equation">½ of '+total+' · '+half+' in each half</div>';
 }else if((m=p.match(/rectangle is (\d+) cm(?: long and| by) (\d+)(?: cm wide)?/i))){
  const a=+m[1],b=+m[2];html='<div class="visual-caption">Rectangle area · count the square units</div><div class="visual-grid" style="--cols:'+Math.min(b,10)+'">'+Array.from({length:Math.min(a*b,60)},()=>'<i></i>').join("")+'</div><div class="visual-equation">'+a+' × '+b+' square units</div>';
 }else if((m=p.match(/reduced by (\d+)%/i))){
  const pct=+m[1];html='<div class="visual-caption">A price reduction</div><div class="visual-percent"><span style="width:'+pct+'%"></span></div><div class="visual-equation">'+pct+'% of the price is taken off</div>';
 }else if((m=p.match(/x \+ (\d+) = (\d+)/i))){
  html='<div class="visual-caption">Keep both sides balanced</div><div class="visual-balance"><span>❔ + '+m[1]+'</span><b>＝</b><span>'+m[2]+'</span></div><div class="visual-equation">Undo the addition to find x</div>';
 }else if((m=p.match(/angle on a straight line is (\d+)°/i))){
  const angle=+m[1];html='<div class="visual-caption">Angles on a straight line add to 180°</div><div class="visual-angle"><span style="--angle:'+angle+'deg"></span></div><div class="visual-equation">'+angle+'° + ? = 180°</div>';
 }else if((m=p.match(/bag has (\d+) red and (\d+) blue counters/i))){
  const red=+m[1],blue=+m[2];html='<div class="visual-caption">Counters in the bag</div><div class="visual-counters">'+Array.from({length:red},()=>'<i class="counter red"></i>').join("")+Array.from({length:blue},()=>'<i class="counter blue"></i>').join("")+'</div><div class="visual-equation">'+red+' red out of '+(red+blue)+' counters</div>';
 }else if((m=p.match(/recipe uses (\d+) cups of flour for (\d+) cakes/i))){
  html='<div class="visual-caption">Double the recipe</div><div class="visual-recipe">'+card("🥣","Flour",m[1]+" cups")+card("🎂","Cakes",m[2]+" cakes")+card("🥣","Flour × 2",(m[1]*2)+" cups")+'</div>';
 }else if((m=p.match(/spinner has (\d+) equal sections/i))){
  html='<div class="visual-caption">One equal section of the spinner</div><div class="visual-spinner">'+Array.from({length:Math.min(+m[1],12)},(_,i)=>'<i style="--i:'+i+'"></i>').join("")+'</div><div class="visual-equation">1 part out of '+m[1]+'</div>';
 }else if((m=p.match(/costs £(\d+).*pay with £10/i))){
  html='<div class="visual-caption">Pay with a ten-pound note</div><div class="visual-money">'+card("🪙","Cost","£"+m[1])+card("💷","You pay","£10")+card("🪙","Change","?")+'</div>';
 }else if((m=p.match(/(\d+) toy cars/i))){
  html='<div class="visual-caption">Each car has four wheels</div><div class="visual-cars">'+Array.from({length:Math.min(+m[1],6)},()=>'<span>🚗</span>').join("")+'</div><div class="visual-equation">'+m[1]+' cars × 4 wheels</div>';
 }else if((m=p.match(/pattern goes red, blue, red, blue/i))){
  html='<div class="visual-caption">What colour comes next?</div><div class="visual-pattern"><i class="red"></i><i class="blue"></i><i class="red"></i><i class="blue"></i><i class="mystery">?</i></div>';
 }else if((m=p.match(/What is (\d+) × (\d+)\?/i))){
  html='<div class="visual-caption">Multiplication makes equal groups</div><div class="visual-groups">'+Array.from({length:Math.min(+m[1],8)},()=>'<div class="visual-group">'+tile(Math.min(+m[2],10))+'</div>').join("")+'</div><div class="visual-equation">'+m[1]+' groups of '+m[2]+'</div>';
 }else if((m=p.match(/(\d+) × (\d+)/))){
  html='<div class="visual-caption">Work with the numbers</div><div class="visual-number-cards">'+card("🧱","First number",m[1])+card("✖️","Multiply",m[2])+'</div>';
 }else if((m=p.match(/(\d+) ÷ (\d+)/))){
  html='<div class="visual-caption">Division is equal sharing</div><div class="visual-number-cards">'+card("🧱","Total",m[1])+card("🧺","Groups",m[2])+'</div>';
 }else if(p.match(/circle|square|triangle/i)){
  html='<div class="visual-shapes"><div class="shape-circle">●</div><div class="shape-square">■</div><div class="shape-triangle">▲</div></div><div class="visual-caption">Look at the sides and corners</div>';
 }else if(nums.length>=2){
  html='<div class="visual-caption">Your number challenge</div><div class="visual-number-cards">'+card("🔢","Number one",nums[0])+card("➕","Number two",nums[1])+'</div>';
 }
 return html||'<div class="visual-caption">Think it through, one step at a time</div><div class="visual-generic">🧱　🔢　🧱</div>';
}
function renderManipulative(q){
 const p=q.prompt,area=$("visualArea");let html="",config=null,m;
 if((m=p.match(/Count the blocks/i)))config={kind:"count",total:[...q.visual.matchAll(/visual-block/g)].length||1,label:"Tap each block once as you count"};
 else if((m=p.match(/You have (\d+) blocks and find (\d+) more/i)))config={kind:"stepper",start:+m[1],unit:"blocks",label:"Add blocks to your pile"};
 else if((m=p.match(/A chest has (\d+) gems\. You use (\d+)/i)))config={kind:"stepper",start:+m[1],unit:"gems",label:"Take gems out of the chest"};
 else if((m=p.match(/There are (\d+) rows with (\d+) blocks in each row/i)))config={kind:"array",rows:+m[1],cols:+m[2],label:"Build the same number of rows and blocks"};
 else if((m=p.match(/What is (\d+) × (\d+)\?/i)||p.match(/Calculate (\d+) × (\d+)\./i)))config={kind:"array",rows:+m[1],cols:+m[2],label:"Build the multiplication array"};
 else if((m=p.match(/Share (\d+) blocks equally into (\d+) groups/i)))config={kind:"share",total:+m[1],groups:+m[2],label:"Share every block between the groups"};
 else if((m=p.match(/What is one half of (\d+)\?/i)))config={kind:"halves",total:+m[1],label:"Split the blocks into two equal halves"};
 else if((m=p.match(/rectangle is (\d+) cm(?: long and| by) (\d+)(?: cm wide)?/i)))config={kind:"area",rows:+m[1],cols:+m[2],label:"Tap each square to count the area"};
 if(!config)return;
 if(config.kind==="count")html='<div class="manipulative count-game" data-kind="count"><div class="manip-title">🍓 '+config.label+'</div><div class="count-objects" id="countObjects"></div><div class="count-progress" id="countProgress">0 of '+config.total+' counted</div><button type="button" class="count-reset" data-count-reset>Start again</button><small>Tap each picture. Watch your count grow!</small></div>';
 if(config.kind==="stepper")html='<div class="manipulative" data-kind="stepper" data-value="'+config.start+'"><div class="manip-title">👐 '+config.label+'</div><div class="manip-blocks" id="manipBlocks"></div><div class="manip-controls"><button type="button" data-step="-1" aria-label="Remove one">−</button><strong id="manipValue">'+config.start+'</strong><button type="button" data-step="1" aria-label="Add one">+</button></div><small>Change the amount one block at a time.</small></div>';
 if(config.kind==="array")html='<div class="manipulative" data-kind="array" data-rows="1" data-cols="1"><div class="manip-title">🧱 '+config.label+'</div><div class="manip-array" id="manipArray"></div><div class="manip-controls"><button type="button" data-dim="rows" data-step="-1">− row</button><strong id="manipValue">1 × 1</strong><button type="button" data-dim="rows" data-step="1">+ row</button><button type="button" data-dim="cols" data-step="-1">− each</button><button type="button" data-dim="cols" data-step="1">+ each</button><button type="button" data-array-confirm>Use this array</button></div><small>Build the array, then use it as your answer.</small></div>';
 if(config.kind==="share")html='<div class="manipulative" data-kind="share"><div class="manip-title">🧺 '+config.label+'</div><div class="share-pile" id="sharePile"></div><div class="share-groups" id="shareGroups"></div><div class="manip-controls"><button type="button" data-share="reset">Start again</button></div><small id="shareStatus">Drag a block into a group, or tap to pick it up and tap a group.</small></div>';
 if(config.kind==="halves")html='<div class="manipulative" data-kind="halves"><div class="manip-title">🍕 '+config.label+'</div><div class="half-trays"><div><b>Half A <span id="halfACount">0</span></b><div class="half-tray" id="halfA"></div></div><div><b>Half B <span id="halfBCount">0</span></b><div class="half-tray" id="halfB"></div></div></div><div class="manip-controls"><button type="button" data-half="A">Put next block in A</button><button type="button" data-half="B">Put next block in B</button><button type="button" data-half="reset">Start again</button></div><small id="halfStatus">Choose which half gets each block.</small></div>';
 if(config.kind==="area")html='<div class="manipulative" data-kind="area"><div class="manip-title">📐 '+config.label+'</div><div class="area-tiles" id="areaTiles"></div><div class="manip-controls"><strong id="manipValue">0 counted</strong><button type="button" data-area="reset">Reset count</button></div><small>Tap each square once to count it.</small></div>';
 const wrap=document.createElement("div");wrap.innerHTML=html;area.append(wrap.firstElementChild);
 const model=area.querySelector(".manipulative"),block=()=>'<i class="manip-tile"></i>';
 if(config.kind==="count"){
  const counted=new Set(),emojis=["🍓","🍎","🫐","🍊","🍐","🍇","🍒","🍋","🍉","🥝"];
  const draw=()=>{$("countObjects").innerHTML=Array.from({length:config.total},(_,i)=>'<button type="button" class="count-object '+(counted.has(i)?"counted":"")+'" data-count="'+i+'" aria-label="Count object '+(i+1)+'">'+emojis[i%emojis.length]+'</button>').join("");$("countProgress").textContent=counted.size+" of "+config.total+" counted";selectedAnswer=counted.size===config.total?config.total:null;};
  draw();model.addEventListener("click",e=>{const item=e.target.closest("[data-count]");if(item){const i=Number(item.dataset.count);if(counted.has(i))counted.delete(i);else counted.add(i);draw();}else if(e.target.closest("[data-count-reset]")){counted.clear();draw();}});
 }else if(config.kind==="stepper"){
  const draw=()=>{const n=Number(model.dataset.value);$("manipValue").textContent=n;$("manipBlocks").innerHTML=Array.from({length:Math.min(n,40)},block).join("");};
  draw();selectedAnswer=null;model.addEventListener("click",e=>{const b=e.target.closest("[data-step]");if(!b)return;const n=Math.max(0,Math.min(2000,Number(model.dataset.value)+Number(b.dataset.step)));model.dataset.value=n;draw();selectedAnswer=n;});
 }else if(config.kind==="array"){
  const draw=()=>{const r=Number(model.dataset.rows),c=Number(model.dataset.cols);$("manipValue").textContent=r+" × "+c+" = "+(r*c);$("manipArray").style.setProperty("--cols",Math.min(c,12));$("manipArray").innerHTML=Array.from({length:r},()=>'<div>'+Array.from({length:c},block).join("")+'</div>').join("");};
  draw();selectedAnswer=null;model.addEventListener("click",e=>{const b=e.target.closest("[data-dim]");if(b){const k=b.dataset.dim;model.dataset[k]=Math.max(1,Math.min(12,Number(model.dataset[k])+Number(b.dataset.step)));draw();selectedAnswer=null;return;}if(e.target.closest("[data-array-confirm]")){selectedAnswer=Number(model.dataset.rows)*Number(model.dataset.cols);$("manipValue").textContent=model.dataset.rows+" × "+model.dataset.cols+" = "+selectedAnswer+" ✓";}});
 }else if(config.kind==="share"){
  const groups=Array(config.groups).fill(0);let placed=0,activeBlock=false;
  const draw=()=>{$("sharePile").innerHTML=activeBlock?'<button type="button" class="share-pick selected" draggable="true" data-pick-block>🧱 Ready to place</button>':(placed<config.total?'<button type="button" class="share-pick" draggable="true" data-pick-block>🧱 Drag me to a group</button>':'<span class="share-finished">All blocks placed!</span>');$("shareGroups").innerHTML=groups.map((n,i)=>'<button type="button" class="share-group drop-group" data-drop-group="'+i+'"><b>Group '+(i+1)+'</b><span>'+Array.from({length:n},block).join("")+'</span><strong>'+n+'</strong><small>Drop a block here</small></button>').join("");$("shareStatus").textContent=activeBlock?"Now tap the group where this block belongs.":placed===config.total?"All blocks shared. Are the groups equal?":(config.total-placed)+" blocks left to place.";selectedAnswer=placed===config.total&&groups.every(n=>n===groups[0])?groups[0]:null;};
  draw();model.addEventListener("dragstart",e=>{if(e.target.closest("[data-pick-block]")&&placed<config.total){e.dataTransfer.setData("text/plain","minemath-block");e.dataTransfer.effectAllowed="move";activeBlock=true;}});model.addEventListener("dragover",e=>{if(e.target.closest("[data-drop-group]")){e.preventDefault();e.dataTransfer.dropEffect="move";}});model.addEventListener("drop",e=>{const target=e.target.closest("[data-drop-group]");if(!target)return;e.preventDefault();if(placed<config.total){groups[Number(target.dataset.dropGroup)]++;placed++;activeBlock=false;draw();}});model.addEventListener("click",e=>{if(e.target.closest("[data-share=reset]")){groups.fill(0);placed=0;activeBlock=false;draw();return;}if(e.target.closest("[data-pick-block]")&&!activeBlock&&placed<config.total){activeBlock=true;draw();return;}const target=e.target.closest("[data-drop-group]");if(target&&activeBlock){groups[Number(target.dataset.dropGroup)]++;placed++;activeBlock=false;draw();}});
 }else if(config.kind==="halves"){
  const halves={A:0,B:0};let placed=0;
  const draw=()=>{$("halfA").innerHTML=Array.from({length:halves.A},block).join("");$("halfB").innerHTML=Array.from({length:halves.B},block).join("");$("halfACount").textContent=halves.A;$("halfBCount").textContent=halves.B;$("halfStatus").textContent=placed===config.total?(halves.A===halves.B?"Great work — both halves are equal!":"The halves are different sizes. Try again."):(config.total-placed)+" blocks left to place.";selectedAnswer=placed===config.total&&halves.A===halves.B?halves.A:null;};
  draw();model.addEventListener("click",e=>{const b=e.target.closest("[data-half]");if(!b)return;if(b.dataset.half==="reset"){halves.A=0;halves.B=0;placed=0;}else if(placed<config.total){halves[b.dataset.half]++;placed++;}draw();});
 }else if(config.kind==="area"){
  const total=config.rows*config.cols,counted=new Set();
  const draw=()=>{$("areaTiles").innerHTML=Array.from({length:total},(_,i)=>'<button type="button" class="area-tile '+(counted.has(i)?"counted":"")+'" data-tile="'+i+'" aria-label="Square '+(i+1)+'">'+(counted.has(i)?"✓":"")+'</button>').join("");$("manipValue").textContent=counted.size+" / "+total+" counted";selectedAnswer=counted.size===total?total:null;};
  draw();model.addEventListener("click",e=>{const t=e.target.closest("[data-tile]");if(t){const i=Number(t.dataset.tile);if(counted.has(i))counted.delete(i);else counted.add(i);draw();}else if(e.target.closest("[data-area=reset]")){counted.clear();draw();}});
 }
}
function renderQuestion(){
 const q=makeQuestion(currentIndex,activeDate),data=dayData(activeDate);currentQuestion=q;selectedAnswer=null;
 const ageStyles={"4-7":"age-little","7-11":"age-primary","11-14":"age-quest","14-16":"age-gcse","16+":"age-expert"};
 const ageCopy={"4-7":{step:"Game",title:"Let's play and explore!",prompt:"YOUR LITTLE CHALLENGE",visual:"LOOK AT THE PICTURES",answer:"YOUR TURN"},"7-11":{step:"Mission",title:"Ready, set, solve!",prompt:"YOUR MATHS MISSION",visual:"BUILD IT OR PICTURE IT",answer:"CHOOSE OR TYPE"},"11-14":{step:"Quest",title:"Solve the next puzzle",prompt:"THE CHALLENGE",visual:"VISUALISE THE PROBLEM",answer:"YOUR SOLUTION"},"14-16":{step:"Challenge",title:"Work it through",prompt:"PROBLEM",visual:"WORKING OUT",answer:"ENTER YOUR ANSWER"},"16+":{step:"Practice",title:"Apply your maths",prompt:"PRACTICE QUESTION",visual:"EXPLORE THE METHOD",answer:"YOUR ANSWER"}};
 const age=state.age,style=ageStyles[age]||"age-primary",copy=ageCopy[age]||ageCopy["7-11"];
 $("activityView").classList.remove("age-little","age-primary","age-quest","age-gcse","age-expert");$("activityView").classList.add(style);
 $("activityStep").textContent=`${copy.step} ${currentIndex+1} of 20`;$("activityTopic").textContent=q.topic;$("activityBar").style.width=(data.done.length/20*100)+"%";
 $("activityBadge").textContent=q.icon;$("activityType").textContent=q.topic.toUpperCase();$("questionTitle").textContent=age==="4-7"?"Let's play and explore!":age==="7-11"?"Ready, set, solve!":age==="11-14"?"Solve the next puzzle":age==="14-16"?"Work it through":"Apply your maths";$("questionPrompt").textContent=q.prompt;
 document.querySelector(".question-prompt-wrap .content-label").textContent=copy.prompt;document.querySelector(".question-visual-wrap .content-label").textContent=copy.visual;document.querySelector(".question-answer-wrap .content-label").textContent=copy.answer;
 $("visualArea").innerHTML=visualForQuestion(q);renderManipulative(q);$("demoPanel").classList.add("hidden");$("demoStep").textContent="";$("demoProgress").textContent="";$("demoNext").textContent="Show next step →";demoSteps=[];demoIndex=0;$("hintText").classList.add("hidden");$("hintText").textContent=q.hint;$("feedback").className="feedback hidden";$("checkAnswer").classList.remove("hidden");$("nextActivity").classList.add("hidden");
 $("hintButton").disabled=false;
 const area=$("answerArea");area.innerHTML="";
 const answerLabel=document.createElement("p");answerLabel.className="answer-instruction";answerLabel.textContent=age==="4-7"?(q.options?"Tap the answer you think is right.":"Count it out, then type your number."):age==="7-11"?(q.options?"Choose the best answer.":"You can work it out using the picture."):age==="11-14"?(q.options?"Select your answer.":"Show your answer when you're ready."):(q.options?"Select the correct answer.":"Enter your answer when you are ready.");area.append(answerLabel);
 if(q.options){q.options.forEach(opt=>{const b=document.createElement("button");b.className="answer-option";b.textContent=opt;b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>{selectedAnswer=opt;area.querySelectorAll(".answer-option").forEach(x=>{x.classList.remove("chosen");x.setAttribute("aria-pressed","false");});b.classList.add("chosen");b.setAttribute("aria-pressed","true");});area.append(b);});}
 else{const input=document.createElement("input");input.className="answer-input";input.id="answerInput";input.type="text";input.inputMode="decimal";input.autocomplete="off";input.placeholder="Write your answer here";input.setAttribute("aria-label","Your answer");input.addEventListener("keydown",e=>{if(e.key==="Enter")checkAnswer();});area.append(input);}
 if(state.settings.readAloud)speak(q.prompt);
}
function startActivity(){ $("mainContent").classList.add("hidden");$("gameView").classList.add("hidden");$("activityView").classList.remove("hidden");const data=dayData(activeDate);currentIndex=0;while(currentIndex<20&&data.done.includes(currentIndex))currentIndex++;if(currentIndex>=20){showCompletion();return;}renderQuestion();window.scrollTo(0,0);}
function answerValue(){if(selectedAnswer!==null)return selectedAnswer;if(currentQuestion.options)return "";return $("answerInput")?.value.trim()??"";}
function isCorrect(value,expected){if(typeof expected==="number"){if(value==="")return false;return Number(value)===expected;}return String(value).trim().toLowerCase()===String(expected).trim().toLowerCase();}
function checkAnswer(){
 const value=answerValue(),data=dayData(activeDate);if(value===""){showFeedback("That's okay. Choose an answer or type one when you're ready.","try");return;}
 data.attempts[currentIndex]=(data.attempts[currentIndex]||0)+1;
 if(isCorrect(value,currentQuestion.answer)){
  if(!data.done.includes(currentIndex))data.done.push(currentIndex);save();$("activityBar").style.width=(data.done.length/20*100)+"%";
  showFeedback(["Yes! You worked that out! 🌟","That's it! Brilliant exploring!","You got it! Every step is progress."][currentIndex%3],"good");
  $("checkAnswer").classList.add("hidden");$("nextActivity").classList.remove("hidden");
  if(data.done.length===20)data.unlocked=true;
 }else{
  showFeedback("Not quite — that's all right. Let's look at a hint and have another go.","try");
  $("hintText").classList.remove("hidden");$("hintText").textContent=currentQuestion.hint;
  $("checkAnswer").textContent="Try again →";
 }
 save();
}
function startGuidedDemo(){
 const explanation=currentQuestion.explain||currentQuestion.hint||"Take one small step at a time.";
 demoSteps=explanation.split(/(?<=[.!?])\s+/).filter(Boolean);
 if(!demoSteps.length)demoSteps=[explanation];
 demoIndex=0;$("feedback").classList.add("hidden");$("demoPanel").classList.remove("hidden");
 $("demoPanel").classList.remove("demo-appear");void $("demoPanel").offsetWidth;$("demoPanel").classList.add("demo-appear");
 showGuidedDemoStep();if(state.settings.readAloud)speak(demoSteps[0]);
}
function showGuidedDemoStep(){
 $("demoStep").textContent=demoSteps[demoIndex]||"Well done. You've worked through the example!";
 $("demoProgress").textContent="Step "+(demoIndex+1)+" of "+demoSteps.length;
 $("demoNext").textContent=demoIndex>=demoSteps.length-1?"Let's try it!":"Show next step →";
}
function advanceGuidedDemo(){
 if(demoIndex<demoSteps.length-1){demoIndex++;showGuidedDemoStep();if(state.settings.readAloud)speak(demoSteps[demoIndex]);}
 else{$("demoPanel").classList.add("hidden");$("answerInput")?.focus();}
}
function showFeedback(msg,type){$("feedback").textContent=msg;$("feedback").className=`feedback ${type}`;}
function showCompletion(){
 $("activityView").classList.add("hidden");$("mainContent").classList.remove("hidden");renderDashboard();
 $("rewardLock").innerHTML='<span>🎉</span><b>Block Builder unlocked!</b><small>Your bonus world is ready</small>';
 toast("You completed today's adventure. Your bonus game is unlocked!");window.scrollTo(0,0);
}
function nextActivity(){
 const data=dayData(activeDate);if(data.done.length===20){showCompletion();return;}
 currentIndex++;while(currentIndex<20&&data.done.includes(currentIndex))currentIndex++;
 if(currentIndex>=20){showCompletion();return;}renderQuestion();window.scrollTo({top:0,behavior:"smooth"});
}
function showGame(){if(!dayData().unlocked&&dayProgress()<20){toast("Complete all 20 activities to open this world.");return;}dayData().unlocked=true;save();$("mainContent").classList.add("hidden");$("activityView").classList.add("hidden");$("gameView").classList.remove("hidden");renderAdventure();renderWorld();window.scrollTo(0,0);}


let voxelGL=null,voxelProgram=null,voxelBuffer=null,voxelCanvas=null;
function voxelInit(){
 if(voxelGL)return true;voxelCanvas=$("voxelCanvas");if(!voxelCanvas)return false;
 try{const gl=voxelCanvas.getContext("webgl",{alpha:false,antialias:true})||voxelCanvas.getContext("experimental-webgl");if(!gl)return false;voxelGL=gl;
 const vs=gl.createShader(gl.VERTEX_SHADER),fs=gl.createShader(gl.FRAGMENT_SHADER);
 gl.shaderSource(vs,"attribute vec3 aPosition;attribute vec3 aColor;uniform mat4 uMVP;varying vec3 vColor;void main(){gl_Position=uMVP*vec4(aPosition,1.0);vColor=aColor;}");
 gl.shaderSource(fs,"precision mediump float;varying vec3 vColor;void main(){gl_FragColor=vec4(vColor,1.0);}");
 gl.compileShader(vs);gl.compileShader(fs);if(!gl.getShaderParameter(vs,gl.COMPILE_STATUS)||!gl.getShaderParameter(fs,gl.COMPILE_STATUS))throw Error("Shader compile failed");
 voxelProgram=gl.createProgram();gl.attachShader(voxelProgram,vs);gl.attachShader(voxelProgram,fs);gl.linkProgram(voxelProgram);if(!gl.getProgramParameter(voxelProgram,gl.LINK_STATUS))throw Error("Shader link failed");
 voxelBuffer=gl.createBuffer();gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);return true;
 }catch(e){voxelGL=null;voxelCanvas.classList.add("voxel-fallback");return false;}
}
function matPerspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),nf=1/(near-far);return [f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0];}
function matLookAt(eye,center,up){const norm=v=>{const l=Math.hypot(...v)||1;return v.map(n=>n/l)},sub=(a,b)=>a.map((n,i)=>n-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],z=norm(sub(eye,center)),x=norm(cross(up,z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-x.reduce((s,v,i)=>s+v*eye[i],0),-y.reduce((s,v,i)=>s+v*eye[i],0),-z.reduce((s,v,i)=>s+v*eye[i],0),1];}
function matMultiply(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function drawVoxelWorld(){
 if(!voxelInit())return;const gl=voxelGL,canvas=voxelCanvas,rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.6),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 gl.viewport(0,0,w,h);gl.clearColor(.61,.79,.86,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const p=state.adventure.player||{x:0,y:0},px=p.x-3.5,pz=p.y-2.5,view=matLookAt([px+7.8,8.5,pz+10.5],[px,0,pz],[0,1,0]),proj=matPerspective(Math.PI/3,w/h,.1,80),mvp=matMultiply(proj,view),verts=[];
 const shade=[[.83,.91,.72],[.62,.78,.51],[.48,.65,.42],[.73,.85,.61],[.67,.81,.55],[.56,.73,.47]];
 function cube(x,y,z,sx,sy,sz,color){const [r,g,b]=color,x0=x-sx/2,x1=x+sx/2,y0=y-sy/2,y1=y+sy/2,z0=z-sz/2,z1=z+sz/2,faces=[[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]];faces.forEach((f,i)=>{const c=shade[i].map((v,j)=>v*color[j]);[0,1,2,0,2,3].forEach(k=>verts.push(...f[k],...c));});}
 const patterns={meadow:["gggggggg","ggtggggg","ggggwggg","ggggggtg","gwwggggg","gggggggg"],forest:["ttggttgg","tggtttgg","ggggggtg","ttgggggg","ggtggttg","ggggtggg"],cave:["rrrrrrrr","rrcgrrrr","rgrrrcgr","rrgrrrgr","rcrrrrgr","rrrrrrrr"]}[activeRegion];
 const base=activeRegion==="cave"?[.43,.43,.52]:activeRegion==="forest"?[.39,.59,.38]:[.48,.70,.39];
 for(let z=0;z<6;z++)for(let x=0;x<8;x++){const t=patterns[z][x],wx=x-3.5,wz=z-2.5;cube(wx,-.16,wz,.98,.3,.98,t==="w"?[.25,.64,.78]:t==="r"?[.48,.52,.52]:base);if(t==="t"){cube(wx,.48,wz,.32,.95,.32,[.43,.28,.17]);cube(wx,1.25,wz,.95,.95,.95,[.18,.48,.27]);cube(wx,1.72,wz,.62,.65,.62,[.27,.61,.32]);}if(t==="c"){cube(wx,.27,wz,.42,.5,.42,[.36,.34,.48]);cube(wx,.78,wz,.35,.8,.35,[.54,.82,.95]);}if(t==="r")cube(wx,.25,wz,.65,.5,.65,[.48,.52,.52]);}
 const area=adventureRegions[activeRegion],found=regionCollected(activeRegion);area.gems.forEach(([x,z])=>{if(!found.includes(x+","+z)){const wx=x-3.5,wz=z-2.5;cube(wx,.48,wz,.36,.62,.36,[.35,.86,1]);cube(wx,.82,wz,.2,.25,.2,[.83,.96,1]);}});
 const [qx,qz]=area.quest;cube(qx-3.5,.23,qz-2.5,.48,.45,.48,[.96,.72,.25]);
 cube(px,.82,pz,.48,.5,.42,[.94,.66,.43]);cube(px,1.14,pz,.5,.16,.43,[.38,.24,.16]);cube(px,.28,pz,.55,.62,.38,[.16,.53,.39]);cube(px-.34,.3,pz,.18,.5,.2,[.91,.62,.4]);cube(px+.34,.3,pz,.18,.5,.2,[.91,.62,.4]);cube(px-.16,-.13,pz,.2,.34,.24,[.26,.38,.53]);cube(px+.16,-.13,pz,.2,.34,.24,[.26,.38,.53]);cube(px-.1,.85,pz-.215,.055,.07,.025,[.12,.13,.14]);cube(px+.1,.85,pz-.215,.055,.07,.025,[.12,.13,.14]);
 const data=new Float32Array(verts),stride=6;gl.useProgram(voxelProgram);gl.bindBuffer(gl.ARRAY_BUFFER,voxelBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
 const pos=gl.getAttribLocation(voxelProgram,"aPosition"),col=gl.getAttribLocation(voxelProgram,"aColor");gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,stride*4,0);gl.enableVertexAttribArray(col);gl.vertexAttribPointer(col,3,gl.FLOAT,false,stride*4,12);gl.uniformMatrix4fv(gl.getUniformLocation(voxelProgram,"uMVP"),false,new Float32Array(mvp));gl.drawArrays(gl.TRIANGLES,0,data.length/stride);
}
const adventureRegions={
 meadow:{name:"Sunny Meadow",emoji:"🌼",theme:"meadow",gems:[[2,1],[6,1],[4,4],[7,5]],quest:[3,4],reward:"🌻 Meadow flower"},
 forest:{name:"Whispering Forest",emoji:"🌲",theme:"forest",gems:[[1,2],[5,1],[6,4],[3,5]],quest:[6,2],reward:"🍄 Forest mushroom"},
 cave:{name:"Crystal Cave",emoji:"💎",theme:"cave",gems:[[2,1],[6,2],[1,4],[5,5]],quest:[3,3],reward:"🏮 Crystal lantern"}
};
let activeRegion="meadow",questNumbers=null;
function regionCollected(region){return state.adventure.collected[region]||[];}
function regionUnlocked(region){return state.adventure.unlocked.includes(region);}
function unlockRegions(){if(state.adventure.gems>=3&&!regionUnlocked("forest"))state.adventure.unlocked.push("forest");if(state.adventure.gems>=6&&!regionUnlocked("cave"))state.adventure.unlocked.push("cave");}
function renderAdventure(){const a=state.adventure,region=adventureRegions[activeRegion];unlockRegions();$("gemCount").textContent=a.gems;$("forestLock").textContent=regionUnlocked("forest")?"Unlocked":"3 gems";$("caveLock").textContent=regionUnlocked("cave")?"Unlocked":"6 gems";$("regionPicker").querySelectorAll("[data-region]").forEach(b=>{const id=b.dataset.region;b.disabled=!regionUnlocked(id);b.classList.toggle("active",id===activeRegion);b.setAttribute("aria-pressed",String(id===activeRegion));});$("regionName").textContent=region.name;$("regionProgress").textContent=regionCollected(activeRegion).length+" / "+region.gems.length+" crystals found";drawVoxelWorld();const done=a.completedQuests.includes(activeRegion);$("questStatus").textContent=done?"Quest complete — "+region.reward+" earned!":"Solve this area's challenge to earn 2 crystals.";$("startQuest").textContent=done?"Quest completed":"Start quest";$("startQuest").disabled=done;$("questChallenge").classList.add("hidden");$("questChallenge").classList.remove("quest-success");const costs={mushroom:3,lantern:6,portal:8};$("blockPicker").querySelectorAll("[data-block]").forEach(b=>{const cost=costs[b.dataset.block];b.disabled=!!cost&&a.gems<cost;});}
function moveExplorer(dx,dy){const p=state.adventure.player||{x:0,y:0},nx=Math.max(0,Math.min(7,p.x+dx)),ny=Math.max(0,Math.min(5,p.y+dy));if(nx===p.x&&ny===p.y)return;p.x=nx;p.y=ny;state.adventure.player=p;const r=adventureRegions[activeRegion],key=p.x+","+p.y;if(r.gems.some(v=>v[0]===p.x&&v[1]===p.y)&&!regionCollected(activeRegion).includes(key)){state.adventure.collected[activeRegion]=[...regionCollected(activeRegion),key];state.adventure.gems++;unlockRegions();toast("You found a crystal! 💎");}save();renderAdventure();}
function startMathQuest(){
 if(state.adventure.completedQuests.includes(activeRegion))return;
 const age=state.age;let x,y,prompt,answer;
 if(age==="4-7"){x=2+Math.floor(Math.random()*5);y=1+Math.floor(Math.random()*4);prompt="A friendly fox finds "+x+" berries, then "+y+" more. How many berries altogether?";answer=x+y;}
 else if(age==="7-11"){x=3+Math.floor(Math.random()*8);y=2+Math.floor(Math.random()*6);prompt="A builder places "+x+" rows of "+y+" blocks. How many blocks are there altogether?";answer=x*y;}
 else if(age==="11-14"){x=20+Math.floor(Math.random()*80);y=5+Math.floor(Math.random()*6)*5;prompt="A crystal is worth "+x+" points. You collect "+y+"% of its value. How many points is that?";answer=x*y/100;}
 else if(age==="14-16"){x=4+Math.floor(Math.random()*9);y=3+Math.floor(Math.random()*8);prompt="A square garden has sides of "+x+" metres. What is its area?";answer=x*x;}
 else if(age==="16+"){x=3+Math.floor(Math.random()*9);y=2+Math.floor(Math.random()*8);prompt="A map scale is 1 cm to "+x+" km. A route is "+y+" cm long. How many kilometres is it?";answer=x*y;}else{x=4;y=3;prompt="A path is 4 km long. You walk 3 km. How many kilometres are left?";answer=1;}
 questNumbers={answer};
 $("questPrompt").textContent=prompt;$("questAnswer").value="";$("questFeedback").textContent="";$("questChallenge").classList.remove("hidden");$("questAnswer").focus();
}
function checkMathQuest(){
 if(!questNumbers)return;const raw=$("questAnswer").value.trim();if(!raw){$("questFeedback").textContent="Enter an answer when you're ready.";return;}
 if(Math.abs(Number(raw)-questNumbers.answer)<0.0001){
  const a=state.adventure;a.completedQuests.push(activeRegion);a.gems+=2;const reward=adventureRegions[activeRegion].reward;if(!a.resources.includes(reward))a.resources.push(reward);unlockRegions();save();questNumbers=null;renderAdventure();$("questFeedback").textContent="That's right! You earned 2 crystals and "+reward+"!";
  $("questChallenge").classList.remove("hidden");$("questChallenge").classList.add("quest-success");toast("Maths quest complete! 2 crystals collected.");
 }else{$("questFeedback").textContent="Not quite. Try again, or use the hint in your head: break it into smaller steps.";}
}
function selectRegion(region){if(!regionUnlocked(region)){toast("Find more crystals to unlock this area.");return;}activeRegion=region;state.adventure.player={x:0,y:0};save();renderAdventure();}

function renderWorld(){const area=$("builderWorld");area.innerHTML="";const icons={grass:"🌿",dirt:"🟫",stone:"🪨",water:"💧",sand:"🏖️",tree:"🌳",flower:"🌼",crystal:"💎",path:"🟨",mushroom:"🍄",lantern:"🏮",portal:"🌀"};state.world.forEach((block,i)=>{const b=document.createElement("button");b.type="button";b.className="build-cell "+(block||"empty");b.textContent=icons[block]||"";b.setAttribute("aria-label",`Square ${i+1}: ${block||"empty"}`);b.title=`Square ${i+1}: ${block||"empty"}`;b.addEventListener("click",()=>{state.world[i]=chosenBlock==="erase"?"":chosenBlock;save();renderWorld();});area.append(b);});const placed=state.world.filter(Boolean).length;$("worldCount").textContent=`${placed} blocks placed · ${100-placed} spaces free`;$("blockPicker").querySelectorAll("[data-block]").forEach(button=>{const costs={mushroom:3,lantern:6,portal:8};const locked=!!costs[button.dataset.block]&&state.adventure.gems<costs[button.dataset.block];button.disabled=locked;button.title=locked?"Unlock with "+costs[button.dataset.block]+" crystals":button.textContent.trim();});}
function applySettings(){document.body.classList.toggle("soft-mode",!!state.settings.softMode);document.body.classList.toggle("large-text",!!state.settings.largeText);document.body.classList.toggle("reduce-motion",!!state.settings.reduceMotion);$("softMode").checked=!!state.settings.softMode;$("largeText").checked=!!state.settings.largeText;$("reduceMotion").checked=!!state.settings.reduceMotion;$("readAloud").checked=!!state.settings.readAloud;$("soundEffects").checked=!!state.settings.soundEffects;}
function speak(text){if(!("speechSynthesis"in window))return;window.speechSynthesis.cancel();window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));}
let toastTimer;function toast(msg){const el=$("toast");el.textContent=msg;el.classList.remove("hidden");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add("hidden"),3000);}
$("startToday").addEventListener("click",startActivity);$("continueToday").addEventListener("click",startActivity);$("calendarJump").addEventListener("click",()=>$("calendarSection").scrollIntoView({behavior:"smooth"}));
$("ageSelect").addEventListener("change",e=>{state.age=e.target.value;save();toast("Your learning level has been updated.");});
$("prevMonth").addEventListener("click",()=>{monthCursor.setMonth(monthCursor.getMonth()-1);renderCalendar();});$("nextMonth").addEventListener("click",()=>{monthCursor.setMonth(monthCursor.getMonth()+1);renderCalendar();});
$("backHome").addEventListener("click",()=>{$("activityView").classList.add("hidden");$("mainContent").classList.remove("hidden");renderDashboard();});
$("pauseActivity").addEventListener("click",()=>{$("activityView").classList.add("hidden");$("mainContent").classList.remove("hidden");renderDashboard();});
$("hintButton").addEventListener("click",()=>{$("hintText").classList.remove("hidden");if(state.settings.readAloud)speak(currentQuestion.hint);});
$("checkAnswer").addEventListener("click",checkAnswer);$("nextActivity").addEventListener("click",nextActivity);
$("explainButton").addEventListener("click",startGuidedDemo);
$("demoNext").addEventListener("click",advanceGuidedDemo);
$("rewardLock").addEventListener("click",showGame);$("gameHome").addEventListener("click",()=>{$("gameView").classList.add("hidden");$("mainContent").classList.remove("hidden");renderDashboard();});

$("regionPicker").addEventListener("click",e=>{const b=e.target.closest("[data-region]");if(b)selectRegion(b.dataset.region);});
window.addEventListener("keydown",e=>{if($("gameView").classList.contains("hidden")||!$("questChallenge").classList.contains("hidden")||e.target.matches("input,textarea,select"))return;const moves={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],W:[0,-1],S:[0,1],A:[-1,0],D:[1,0]};if(moves[e.key]){e.preventDefault();moveExplorer(...moves[e.key]);}});
$("gameView").querySelector(".move-controls").addEventListener("click",e=>{const b=e.target.closest("[data-move]");if(!b)return;const moves={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};moveExplorer(...moves[b.dataset.move]);});
$("startQuest").addEventListener("click",startMathQuest);$("checkQuest").addEventListener("click",checkMathQuest);
$("questAnswer").addEventListener("keydown",e=>{if(e.key==="Enter")checkMathQuest();});
$("blockPicker").addEventListener("click",e=>{const b=e.target.closest("button[data-block]");if(b){const requestedBlock=b.dataset.block;const costs={mushroom:3,lantern:6,portal:8};if(costs[requestedBlock]&&state.adventure.gems<costs[requestedBlock]){toast("Collect "+costs[requestedBlock]+" crystals to unlock this decoration.");return;}chosenBlock=requestedBlock;$("blockPicker").querySelectorAll("button[data-block]").forEach(button=>{const active=button===b;button.classList.toggle("selected",active);button.setAttribute("aria-pressed",String(active));});toast(chosenBlock==="erase"?"Tap a square to remove its block.":`Selected ${b.textContent.trim()}. Tap a square to place it.`);}});
$("resetWorld").addEventListener("click",()=>{if(confirm("Clear your whole world? Your completed maths activities will stay saved.")){state.world=Array(100).fill("");save();renderWorld();toast("Your building space is ready for a fresh idea.");}});
$("settingsOpen").addEventListener("click",()=>{$("settingsDrawer").classList.remove("hidden");applySettings();});$("settingsClose").addEventListener("click",()=>$("settingsDrawer").classList.add("hidden"));
$("saveSettings").addEventListener("click",()=>{["softMode","largeText","reduceMotion","readAloud","soundEffects"].forEach(k=>state.settings[k]=$(k).checked);save();applySettings();$("settingsDrawer").classList.add("hidden");toast("Your settings have been saved.");});

$("updateApp").addEventListener("click",async()=>{
 const button=$("updateApp"),status=$("updateStatus");
 if(!("serviceWorker"in navigator)){status.textContent="Updates are not supported by this browser.";return;}
 if(!navigator.onLine){status.textContent="Connect to the internet before checking for updates.";toast("You're offline. Connect to Wi-Fi or mobile data and try again.");return;}
 if(updateInProgress)return;
 updateInProgress=true;button.disabled=true;button.textContent="Checking…";status.textContent="Checking for the latest version…";
 try{
  const registration=swRegistration||await navigator.serviceWorker.getRegistration("./");
  if(!registration)throw new Error("MineMath's offline service is not ready yet. Reload the page and try again.");
  swRegistration=registration;
  const previousController=navigator.serviceWorker.controller;
  let foundUpdate=false;
  const onUpdateFound=()=>{foundUpdate=true;status.textContent="A new version was found. Installing it now…";button.textContent="Installing…";};
  registration.addEventListener("updatefound",onUpdateFound,{once:true});
  await registration.update();
  if(registration.waiting){
   foundUpdate=true;status.textContent="New version ready. Refreshing MineMath…";
   registration.waiting.postMessage({type:"SKIP_WAITING"});
  }else if(registration.installing){
   foundUpdate=true;status.textContent="Downloading the latest version…";button.textContent="Installing…";
   await new Promise(resolve=>{
    const worker=registration.installing;
    const finish=()=>{if(worker.state==="activated"||worker.state==="redundant"){worker.removeEventListener("statechange",finish);resolve();}};
    worker.addEventListener("statechange",finish);finish();
   });
   if(registration.waiting)registration.waiting.postMessage({type:"SKIP_WAITING"});
  }
  if(!foundUpdate){
   status.textContent="You're already using the latest version.";
   button.textContent="Check again";toast("MineMath is up to date.");
  }else{
   status.textContent="Update installed. Refreshing…";
   if(!previousController||navigator.serviceWorker.controller!==previousController){location.reload();}
   else{navigator.serviceWorker.addEventListener("controllerchange",()=>location.reload(),{once:true});}
  }
 }catch(error){
  status.textContent=error.message||"Could not check for updates. Please try again.";
  button.textContent="Try again";toast("Couldn't update MineMath. Check your connection and try again.");
 }finally{
  updateInProgress=false;
  if(button.textContent==="Checking…"||button.textContent==="Installing…")button.textContent="Check again";
  button.disabled=false;
 }
});
$("exportProgress").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="minemath-progress.json";a.click();URL.revokeObjectURL(url);});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installButton").disabled=false;});$("installButton").addEventListener("click",async()=>{if(!deferredInstall){toast("Use your browser menu and choose Add to Home Screen.");return;}deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installButton").disabled=true;});
window.addEventListener("online",()=>{$("connectionStatus").textContent="● Ready to explore";});window.addEventListener("offline",()=>{$("connectionStatus").textContent="● Offline mode";});
if("serviceWorker"in navigator&&location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").then(registration=>{swRegistration=registration;}).catch(()=>{}));}
applySettings();renderDashboard();
})();