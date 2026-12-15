"use strict";

// Each pair is [successes, attempts]. No inputs or device data are persisted.
const checks = (() => {
  const forms = [
    {id:"repairs", title:"Bike repairs", story:"Riders chose a shop. The table shows how many repairs were completed the same day.", names:["Pine","Lake"], groups:["Minor","Major"],
      data:[[[16,20],[32,80]],[[56,80],[6,20]]]},
    {id:"deliveries", title:"Parcel deliveries", story:"Senders chose a carrier. The table shows how many parcels arrived on time.", names:["Swift","Cove"], groups:["Near","Far"],
      data:[[[60,80],[7,20]],[[17,20],[36,80]]]}
  ];
  const transfers = [
    {id:"plants", title:"Seedlings", story:"Two growers recorded how many seedlings survived their first month.", names:["Ash","Beech"], groups:["Covered","Open"], data:[[[9,10],[15,30]],[[24,30],[4,10]]]},
    {id:"prints", title:"Print shop", story:"Two printers logged how many jobs were ready by closing time.", names:["Ink","Line"], groups:["Small","Large"],data:[[[21,30],[3,10]],[[8,10],[12,30]]]},
    {id:"buses", title:"City buses", story:"Two depots counted journeys that finished on schedule.",names:["Hill","Park"],groups:["Local","Express"], data:[[[6,10],[18,30]],[[24,30],[4,10]]]},
    {id:"desks", title:"Help desks", story:"Two desks counted how many tickets they resolved in one day.",names:["Blue","Gold"],groups:["Setup","Repair"], data:[[[24,30],[4,10]],[[7,10],[9,30]]]}
  ];
  function rates(d){
    return d.data.map(pair=>{
      const [[p,n],[q,m]]=pair;
      return {groups:[100*p/n,100*q/m],pooled:100*(p+q)/(n+m),equal:50*(p/n+q/m)};
    }).map(row=>({...row,equal:Math.round(row.equal*100)/100}));
  }
  function correct(d,transfer){
    const [a,b]=rates(d);
    const higher=(x,y)=>x===y?"Tie":x>y?d.names[0]:d.names[1];
    if(!transfer)return [higher(a.pooled,b.pooled),higher(a.equal,b.equal),"Not established"];
    const winners=a.groups.map((v,i)=>higher(v,b.groups[i]));
    return [a.equal,b.equal,winners[0]===winners[1]?winners[0]:"Neither"];
  }
  function shuffle(options){
    const result=options.slice();
    for(let i=result.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  function session(){
    const pair=shuffle(forms), extra=shuffle(transfers)[0];
    return pair.concat([Math.random()<.5?extra:{...extra,names:extra.names.slice().reverse(),data:extra.data.slice().reverse()}]);
  }
  function prompts(d,transfer){
    const choose=[...d.names,"Tie"];
    if(transfer)return [
      [d.names[0]+" success rate if each category contributes half (%)",null],
      [d.names[1]+" success rate if each category contributes half (%)",null],
      ["Who had a higher success rate in both categories?",[...d.names,"Neither"]]
    ];
    return [
      ["Who had the higher overall success rate?",choose],
      ["Who leads if the two categories count equally?",choose],
      ["Which provider is proven to cause better outcomes by these records alone?",[...d.names,"Not established"]]
    ];
  }
  function score(d,answers,transfer){
    const expected=correct(d,transfer);
    const questions=prompts(d,transfer);
    if(answers.length!==3||questions.some(([,options],i)=>options?!options.includes(answers[i]):
       !Number.isFinite(answers[i])||answers[i]<0||answers[i]>100))throw Error("Incomplete check");
    const results=expected.map((solution,i)=>({question:questions[i][0],selection:answers[i],solution,correct:solution===answers[i]}));
    return {case:d, rates:rates(d), results, points:results.filter(r=>r.correct).length};
  }
  function summary(records){
    if(records.length!==3)throw Error("Complete all three checks first");
    const [before,after,transfer]=records;
    return {schema:"Countercase-1",unit:"One session, synthetic cases; 1 point per exact first response.",
      before,after,transfer,change:after.points-before.points,
      interpretation:"A descriptive score difference. Forms are parallel by design, not validated. Transfer is separate. No evidence of causal impact or retention."};
  }
  return {forms,transfers,rates,correct,session,prompts,score,summary,shuffle};
})();

if(typeof module!=="undefined"&&module.exports)module.exports=checks;
if(typeof document!=="undefined")(()=>{
  const $=id=>document.getElementById(id);
  const area=$("assessment");
  let cases=[],records=[],stage="idle";
  const labels=["Before","After","Transfer"];
  function el(tag,text,css){
    const node=document.createElement(tag);
    if(text!==undefined)node.textContent=text;
    if(css)node.className=css;
    return node;
  }
  function visible(on){
    $("lesson").hidden=on;
    document.querySelector(".steps").hidden=on;
    area.hidden=!on;
    area.replaceChildren();
  }
  function reset(){
    cases=[];records=[];stage="idle";visible(false);
    $("optional").hidden=false;$("inProgress").hidden=true;$("finishCheck").hidden=true;
    $("again").textContent="Run another experiment ↻";
  }
  function title(tagline,name){
    visible(true);
    const title=el("h1",name);
    title.id="checkHeading";title.tabIndex=-1;
    area.append(el("p",tagline,"label"),title);
    title.focus({preventScroll:true});window.scrollTo(0,0);
  }
  function board(d){
    const panel=el("div",undefined,"panel");
    const table=el("table"), head=el("thead"), body=el("tbody"), row=el("tr");
    const cap=el("caption","Successes out of attempts · Synthetic data","label");
    table.append(cap,head,body);
    for(const text of ["Group",...d.groups]){
      const cell=el("th",text);cell.scope="col";row.append(cell);
    }
    head.append(row);
    d.data.forEach((group,i)=>{
      const line=el("tr"),name=el("th",d.names[i]);name.scope="row";line.append(name);
      group.forEach(([p,n])=>line.append(el("td",p+" / "+n)));
      body.append(line);
    });
    panel.append(table);return panel;
  }
  function ask(i){
    const d=cases[i],extra=i===2;
    stage=labels[i];
    title("Check "+(i+1)+" of 3  /  "+stage,d.title);
    area.append(el("p",d.story),board(d));
    const form=el("form");
    form.autocomplete="off";
    const questions=checks.prompts(d,extra);
    questions.forEach(([question,items],idx)=>{
      const box=el("fieldset"),group=el("div",undefined,"options");
      box.append(el("legend",(idx+1)+". "+question),group);
      for(const value of items?checks.shuffle(items):[null]){
        const label=el("label"),input=el("input");
        input.name="q"+idx;input.required=true;input.autocomplete="off";
        input.type=items?"radio":"number";
        if(items)input.value=value;
        else{
          input.min="0";input.max="100";input.step="any";input.inputMode="decimal";
          input.setAttribute("aria-label",question);
        }
        label.append(input,document.createTextNode(items?value:"%"));
        group.append(label);
      }
      form.append(box);
    });
    const submit=el("button",["Lock answers and start lesson →","Lock answers and try a fresh case →","Lock answers and review →"][i],"primary");
    submit.type="submit";
    form.append(el("p","One submission per check. Feedback appears only after the fresh case. Restart clears all responses.","hint"),submit);
    form.addEventListener("submit",event=>{
      event.preventDefault();
      if(stage!==labels[i]||records.length!==i||!form.reportValidity())return;
      const answers=questions.map(([,choices],idx)=>{
        const field=form.elements.namedItem("q"+idx);
        return choices?field.value:field.valueAsNumber;
      });
      records.push(checks.score(d,answers,extra));
      if(i===0){
        stage="lesson";visible(false);
        $("optional").hidden=true;$("inProgress").hidden=false;
        $("question").focus({preventScroll:true});window.scrollTo(0,0);
      }else if(i===1)ask(2);
      else feedback();
    });
    area.append(form);
  }
  function feedback(){
    const report=checks.summary(records);
    stage="result";title("Session review  /  first responses","What changed?");
    const scores=el("div",undefined,"scores");
    records.forEach((r,i)=>{
      const card=el("div",labels[i]);card.append(el("strong",r.points+" / 3"));scores.append(card);
    });
    area.append(scores,el("p","Change from before to after: "+(report.change>0?"+":"")+report.change+
      " out of 3. The fresh case is scored separately. One session cannot show that the lesson caused improvement."));
    const advice=[
      "Pool the counts first. Divide all successes by all attempts.",
      "Give both groups the same weight by averaging their rates.",
      "People chose a provider. Other differences could explain outcomes."
    ];
    const revisit=report.after.results.map((q,i)=>q.correct?"":advice[i]).filter(Boolean);
    if(report.transfer.points<3)revisit.push("In a new setting, check each denominator separately before comparing the two rates.");
    area.append(el("p",revisit.join(" ")||"Try designing two groups where the combined ranking stays the same. Explain which weights matter.","hint"));
    const actions=el("div",undefined,"actions"),save=el("button","Download anonymous JSON","primary"),again=el("button","Start over ↻","bare");
    save.id="saveCheck";
    save.onclick=()=>{
      if(stage!=="result")return;
      const a=el("a"),file=new Blob([JSON.stringify(report,null,2)],{type:"application/json"});
      const url=URL.createObjectURL(file);
      a.href=url;a.download="countercase-session.json";
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    };
    again.onclick=()=>$("restart").click();
    actions.append(save,again);area.append(actions,el("p","The optional file contains case counts, answers, scoring and the answer key. No names, identifiers, timestamps or device data are included. Keep the file private.","hint"));
    records.forEach((r,i)=>{
      const box=el("section",undefined,"review");
      box.append(el("h2",labels[i]+" · "+r.case.title));
      r.results.forEach(q=>{
        box.append(el("p",q.question),el("p",(q.correct?"Correct · ":"Revisit · ")+
          "You chose "+q.selection+" · Expected "+q.solution,q.correct?"good":"miss"));
      });
      r.rates.forEach((x,j)=>{
        const name=r.case.names[j],[[p,n],[q,m]]=r.case.data[j];
        box.append(el("p",name+" · ("+p+" + "+q+") / ("+n+" + "+m+") = "+x.pooled+
          "% pooled · ("+x.groups[0]+"% + "+x.groups[1]+"%) / 2 = "+x.equal+"% equally weighted","formula"));
      });
      if(i!==2)box.append(el("p","Provider choice was voluntary. An observed difference alone cannot establish a cause.","hint"));
      area.append(box);
    });
    area.append(el("p","The two short forms share a scoring design. Their difficulty has not been calibrated. No learner outcomes have been measured beyond the answers shown here.","hint"));
  }
  $("beginCheck").onclick=()=>{
    if(stage!=="idle"||$("lesson").dataset.stage!=="predict")return;
    cases=checks.session();ask(0);
  };
  $("finishCheck").onclick=()=>{
    if(stage==="lesson"&&$("response").classList.contains("achieved"))ask(1);
  };
  document.querySelector('[data-answer="compare"]').addEventListener("click",()=>{
    if(stage==="lesson"){
      $("finishCheck").hidden=false;
      $("again").textContent="Discard this attempt and restart";
    }
  });
  for(const id of ["restart","again"])$(id).addEventListener("click",reset);
})();
