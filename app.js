(() => {
  "use strict";
  const DATA = window.SPECTRUM_DATA;
  const STORAGE_KEY = "spectrum500-state-v1";
  const TYPE_NAMES = {likert:"Agreement",scale:"1–10 scale",boolean:"True or false",single:"Multiple choice",multi:"Choose multiple"};
  const els = Object.fromEntries([...document.querySelectorAll("[id]")].map(el => [el.id, el]));
  let state = loadState() || freshState();

  function freshState(){return {answers:{},flags:[],section:0,index:0,started:false,completed:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};}
  function saveState(){state.updatedAt=new Date().toISOString();localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}
  function loadState(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY));}catch{return null;}}
  function sectionQuestions(sectionIndex){return DATA.questions.filter(q=>q.section===sectionIndex+1);}
  function currentQuestion(){return sectionQuestions(state.section)[state.index];}
  function showView(id){[els.homeView,els.quizView,els.checkpointView,els.resultsView].forEach(v=>v.classList.add("hidden"));els[id].classList.remove("hidden");window.scrollTo({top:0,behavior:"instant"});}
  function answered(q){const a=state.answers[q.id];return q.type==="multi"?Array.isArray(a):a!==undefined&&a!==null;}

  function begin(){if(!els.consentCheck.checked){els.consentCheck.focus();return;}state=freshState();state.started=true;saveState();renderQuiz();}
  function resume(){state.started=true;renderQuiz();}
  function renderHome(){showView("homeView");const saved=loadState();els.resumeBtn.classList.toggle("hidden",!saved?.started||saved?.completed);}

  function renderQuiz(){showView("quizView");const sec=DATA.sections[state.section], qs=sectionQuestions(state.section), q=currentQuestion();
    els.sectionEyebrow.textContent=`Section ${sec.number} of ${DATA.sections.length}`;els.sectionTitle.textContent=sec.title;
    els.questionCounter.textContent=`Question ${state.index+1} of 25`;const global=(state.section*25)+state.index+1;els.overallCounter.textContent=`${global} / 500`;
    els.sectionProgress.style.width=`${((state.index+1)/25)*100}%`;els.overallProgress.style.width=`${(global/500)*100}%`;
    els.typeBadge.textContent=TYPE_NAMES[q.type];els.questionText.textContent=q.text;
    els.questionHelp.textContent=helpFor(q);els.flagBtn.classList.toggle("active",state.flags.includes(q.id));els.flagBtn.textContent=state.flags.includes(q.id)?"Flagged for review":"Flag for review";
    renderAnswer(q);els.prevBtn.disabled=state.section===0&&state.index===0;els.nextBtn.textContent=state.index===24?"Finish Section":"Next";els.nextBtn.disabled=!answered(q);saveState();renderMap();}

  function helpFor(q){if(q.type==="multi")return "Select every answer that applies. Select none only when none apply.";if(q.type==="scale")return "Choose the number that best matches your typical experience, not only your worst day.";return "Answer for your usual lifelong pattern when possible, not a single recent event.";}
  function renderAnswer(q){els.answerArea.innerHTML="";const a=state.answers[q.id];
    if(q.type==="scale"){const wrap=document.createElement("div");wrap.className="scale-wrap";const value=document.createElement("div");value.className="scale-value";value.textContent=a??5;const input=document.createElement("input");input.type="range";input.min=1;input.max=10;input.step=1;input.value=a??5;const labels=document.createElement("div");labels.className="scale-labels";labels.innerHTML=`<span>${q.minLabel}</span><span>${q.maxLabel}</span>`;input.oninput=()=>{value.textContent=input.value;setAnswer(q,Number(input.value));};wrap.append(value,input,labels);els.answerArea.append(wrap);if(a===undefined)setAnswer(q,5);return;}
    if(q.type==="multi"){q.options.forEach((opt,i)=>{const label=document.createElement("label");label.className="multi-option"+(Array.isArray(a)&&a.includes(i)?" selected":"");const input=document.createElement("input");input.type="checkbox";input.checked=Array.isArray(a)&&a.includes(i);const span=document.createElement("span");span.textContent=opt.label;input.onchange=()=>{let arr=Array.isArray(state.answers[q.id])?[...state.answers[q.id]]:[];arr=input.checked?[...new Set([...arr,i])]:arr.filter(x=>x!==i);setAnswer(q,arr);renderQuiz();};label.append(input,span);els.answerArea.append(label);});if(a===undefined)setAnswer(q,[]);return;}
    const options=q.options;q.options.forEach((label,i)=>{const b=document.createElement("button");b.className="answer-btn"+(a===i?" selected":"");b.textContent=label;b.onclick=()=>{setAnswer(q,i);renderQuiz();};els.answerArea.append(b);});}
  function setAnswer(q,value){state.answers[q.id]=value;saveState();els.nextBtn.disabled=false;els.saveStatus.textContent=`Saved ${new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}`;}

  function next(){const q=currentQuestion();if(!answered(q))return;if(state.index<24){state.index++;renderQuiz();return;}showCheckpoint();}
  function prev(){if(state.index>0){state.index--;renderQuiz();return;}if(state.section>0){state.section--;state.index=24;renderQuiz();}}
  function showCheckpoint(){showView("checkpointView");const sec=DATA.sections[state.section], score=sectionScore(state.section);els.checkpointEyebrow.textContent=`Section ${state.section+1} of 20 complete`;els.checkpointScore.textContent=score;els.checkpointTitle.textContent=sec.title;els.checkpointText.textContent=checkpointText(score,sec.group);els.checkpointBar.querySelector("span").style.width=`${score}%`;els.continueBtn.textContent=state.section===19?"See Final Results":"Continue to Next Section";saveState();}
  function checkpointText(score,group){if(group==="overlap")return score<35?"Few overlap indicators were endorsed.":score<65?"Some alternative or co-occurring patterns deserve attention.":"Strong overlap indicators mean the final autism estimate should be interpreted alongside other conditions.";if(score<25)return "Few patterns were endorsed in this domain.";if(score<45)return "Some patterns were endorsed, but this domain is not strongly elevated.";if(score<65)return "This domain is elevated and contributes meaningful evidence.";if(score<80)return "This domain shows a strong, consistent pattern.";return "This domain shows a very strong and broadly supported pattern.";}
  function continueFromCheckpoint(){
    if(state.section===19){
      const missing=DATA.questions.find(q=>!answered(q));
      if(missing){state.section=missing.section-1;state.index=sectionQuestions(state.section).findIndex(q=>q.id===missing.id);renderQuiz();return;}
      state.completed=true;saveState();renderResults();return;
    }
    state.section++;state.index=0;renderQuiz();
  }

  function rawScore(q){const a=state.answers[q.id];if(a===undefined||a===null)return null;let v=0;if(q.type==="likert"||q.type==="single")v=Number(a);else if(q.type==="boolean")v=Number(a)*4;else if(q.type==="scale")v=((Number(a)-1)/9)*4;else if(q.type==="multi"){v=(a.reduce((s,i)=>s+(q.options[i]?.score||0),0)/q.maxRaw)*4;}if(q.reverse)v=4-v;return Math.max(0,Math.min(4,v));}
  function scoreQuestions(qs){const vals=qs.map(rawScore).filter(v=>v!==null);return vals.length?Math.round((vals.reduce((a,b)=>a+b,0)/(vals.length*4))*100):0;}
  function sectionScore(idx){return scoreQuestions(sectionQuestions(idx));}
  function groupScore(group){return scoreQuestions(DATA.questions.filter(q=>q.group===group));}
  function domainScores(){return DATA.sections.map((s,i)=>({...s,score:sectionScore(i)}));}
  function autismIndex(){const social=groupScore("social"),rrb=groupScore("rrb"),dev=groupScore("developmental"),impact=groupScore("impact"),assoc=groupScore("associated");let score=Math.round(.42*social+.33*rrb+.12*dev+.08*impact+.05*assoc);
    // Autism requires both core clusters. A lopsided profile is capped rather than treated as a full-spectrum result.
    if(social<35||rrb<30)score=Math.min(score,49);else if(social<45||rrb<40)score=Math.min(score,64);
    if(dev<25&&score<80)score=Math.min(score,59);return score;}
  function band(score){if(score<25)return ["Few autistic-pattern indicators","Your answers show limited evidence of a balanced lifelong autism pattern."];if(score<45)return ["Some autistic traits","Several traits are present, but the complete pattern is weak, uneven, or low-impact."];if(score<65)return ["Elevated autism pattern","Your answers show a meaningful autism-like profile. Further assessment is reasonable, especially if masking or functional strain is high."];if(score<80)return ["Strong autism pattern","Your answers show a strong and balanced pattern across core autism domains, with enough developmental or functional evidence to justify formal evaluation."];return ["Very strong autism pattern","Your answers show a very strong, broad, and persistent autism pattern. A professional adult autism assessment is strongly justified."];}
  function supportProfile(){const impact=groupScore("impact"),assoc=groupScore("associated"),rrb=groupScore("rrb");const load=Math.round(.5*impact+.3*assoc+.2*rrb);if(load<35)return "Low current support signal";if(load<60)return "Intermittent / context-specific support";if(load<78)return "Regular support or accommodations likely useful";return "Substantial support needs indicated";}

  function renderResults(){showView("resultsView");const score=autismIndex(),[title,summary]=band(score);const social=groupScore("social"),rrb=groupScore("rrb"),dev=groupScore("developmental"),impact=groupScore("impact"),mask=groupScore("masking");els.finalScore.textContent=score;els.finalBand.textContent=title;els.finalSummary.textContent=summary;els.socialScore.textContent=social;els.rrbScore.textContent=rrb;els.devScore.textContent=dev;els.impactScore.textContent=impact;els.maskScore.textContent=mask;els.supportLevel.textContent=supportProfile();
    els.domainResults.innerHTML="";domainScores().forEach(d=>{const row=document.createElement("div");row.className="domain-row";row.innerHTML=`<div class="label">${d.number}. ${d.title}</div><div class="bar"><span style="width:${d.score}%"></span></div><strong>${d.score}</strong>`;els.domainResults.append(row);});
    els.interpretTitle.textContent=title;els.interpretBody.innerHTML=interpretation(score,{social,rrb,dev,impact,mask});renderOverlap();}
  function interpretation(score,s){const pieces=[];pieces.push(`<p><strong>Core balance:</strong> Social communication scored ${s.social}/100 and repetitive, focused, or sensory patterns scored ${s.rrb}/100. The algorithm requires both clusters to be elevated before it returns a strong spectrum prediction.</p>`);pieces.push(`<p><strong>Lifelong pattern:</strong> Developmental evidence scored ${s.dev}/100. Autism is developmental, so a low childhood-history score lowers confidence even when current traits are high.</p>`);pieces.push(`<p><strong>Visibility:</strong> Masking and compensation scored ${s.mask}/100. A high masking score can explain why outward behavior looks more typical than the internal effort and recovery cost.</p>`);pieces.push(`<p><strong>Impact:</strong> Functional impact scored ${s.impact}/100. Support needs are estimated from real-world strain and accommodations, not intelligence, employment, speech, or appearance.</p>`);if(score>=65)pieces.push(`<p><strong>Next step:</strong> Save this report and bring it to a clinician experienced in adult and high-masking autism. Developmental examples and input from someone who knew you in childhood can make the evaluation more accurate.</p>`);else pieces.push(`<p><strong>Next step:</strong> Review the highest domains and overlap flags. A clinician may still be useful when one domain is severe, daily functioning is impaired, or another neurodevelopmental or mental-health condition is suspected.</p>`);return pieces.join("");}
  function renderOverlap(){const qs=sectionQuestions(19);const names=["Attention / impulsivity pattern","Fear-of-judgment pattern","Intrusive-thought / compulsion pattern","Trauma-linked onset pattern","Episodic mood, sleep, or health pattern"];els.overlapFlags.innerHTML="";for(let i=0;i<5;i++){const score=scoreQuestions(qs.slice(i*5,i*5+5));const level=score<35?"Low":score<65?"Moderate":"High";const d=document.createElement("div");d.className="overlap-flag";d.innerHTML=`<strong>${names[i]} — ${level} (${score})</strong><div class="flag-meter"><span style="width:${score}%"></span></div>`;els.overlapFlags.append(d);}}

  function renderMap(){
    if(!els.sectionMap)return;
    els.sectionMap.innerHTML="";
    const firstIncomplete=DATA.sections.findIndex((_,idx)=>!sectionQuestions(idx).every(answered));
    DATA.sections.forEach((sec,i)=>{
      const qs=sectionQuestions(i),done=qs.every(answered),count=qs.filter(answered).length;
      const locked=firstIncomplete!==-1&&i>firstIncomplete;
      const b=document.createElement("button");
      b.className=`section-link ${done?"done":""} ${i===state.section?"current":""}`;
      b.disabled=locked;
      b.innerHTML=`<span class="num">${sec.number}</span><span><strong>${sec.title}</strong><small>${locked?"Complete earlier sections first":`${count}/25 answered`}</small></span><span>${done?"Complete":""}</span>`;
      b.onclick=()=>{if(locked)return;state.section=i;const first=qs.findIndex(q=>!answered(q));state.index=first===-1?0:first;els.mapDialog.close();renderQuiz();};
      els.sectionMap.append(b);
    });
  }
  function toggleFlag(){const id=currentQuestion().id;state.flags=state.flags.includes(id)?state.flags.filter(x=>x!==id):[...state.flags,id];saveState();renderQuiz();}
  function downloadReport(){const score=autismIndex(),[title,summary]=band(score);const lines=["SPECTRUM 500 — ADULT AUTISM PATTERN REPORT",`Completed: ${new Date().toLocaleString()}`,"",`Autism Pattern Prediction: ${score}/100`,title,summary,"",`Social communication: ${groupScore("social")}/100`,`Repetition + sensory: ${groupScore("rrb")}/100`,`Developmental evidence: ${groupScore("developmental")}/100`,`Functional impact: ${groupScore("impact")}/100`,`Masking / compensation: ${groupScore("masking")}/100`,`Support profile: ${supportProfile()}`,"","DOMAIN SCORES",...domainScores().map(d=>`${d.number}. ${d.title}: ${d.score}/100`),"","LIMIT: This is a research-informed prediction, not a clinical diagnosis. The scoring model has not been prospectively validated against a clinician-diagnosed sample."];const blob=new Blob([lines.join("\n")],{type:"text/plain"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="spectrum-500-report.txt";a.click();URL.revokeObjectURL(a.href);}
  function startOver(){if(!confirm("Delete all saved answers and restart?"))return;localStorage.removeItem(STORAGE_KEY);state=freshState();els.consentCheck.checked=false;renderHome();}

  els.startBtn.onclick=begin;els.resumeBtn.onclick=resume;els.prevBtn.onclick=prev;els.nextBtn.onclick=next;els.flagBtn.onclick=toggleFlag;els.mapBtn.onclick=()=>{renderMap();els.mapDialog.showModal();};els.closeMapBtn.onclick=()=>els.mapDialog.close();els.reviewSectionBtn.onclick=()=>renderQuiz();els.continueBtn.onclick=continueFromCheckpoint;els.downloadBtn.onclick=downloadReport;els.printBtn.onclick=()=>window.print();els.startOverBtn.onclick=startOver;els.sourcesBtn.onclick=()=>els.sourcesDialog.showModal();els.closeSourcesBtn.onclick=()=>els.sourcesDialog.close();
  if(state.completed)renderResults();else renderHome();
})();