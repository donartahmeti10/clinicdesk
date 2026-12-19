"use strict";
const cases = Object.freeze([
  Object.freeze({id:"CD-001",ref:"APT-101",invoice:"INV-201",slot:"09:00",desk:"Desk A",type:"Intake",record:"Open",appointment:"Confirmed",billing:"Unpaid",cents:6500}),
  Object.freeze({id:"CD-002",ref:"APT-102",invoice:"INV-202",slot:"09:30",desk:"Desk B",type:"Follow-up",record:"Open",appointment:"Scheduled",billing:"Settled",cents:4500}),
  Object.freeze({id:"CD-003",ref:"APT-103",invoice:"INV-203",slot:"10:15",desk:"Desk A",type:"Document review",record:"Open",appointment:"Confirmed",billing:"Unpaid",cents:3000}),
  Object.freeze({id:"CD-004",ref:"APT-104",invoice:"INV-204",slot:"11:00",desk:"Desk C",type:"Follow-up",record:"Archived",appointment:"Completed",billing:"Settled",cents:4500}),
  Object.freeze({id:"CD-005",ref:"APT-105",invoice:"INV-205",slot:"12:30",desk:"Desk B",type:"Intake",record:"Open",appointment:"Scheduled",billing:"Unpaid",cents:6500}),
  Object.freeze({id:"CD-006",ref:"APT-106",invoice:"INV-206",slot:"14:00",desk:"Desk C",type:"Document review",record:"Archived",appointment:"Cancelled",billing:"Voided",cents:3000})
]);
const field = {appointments:"appointment", records:"record", billing:"billing"};
const views = {
  appointments: ["Appointments", "Review scheduled visits and update their simulated status.", "Schedule", "A fictional clinic day"],
  records: ["Records", "Browse anonymized, fictional administrative records.", "Records directory", "No names, medical histories or health data"],
  billing: ["Billing", "Review sample balances and change simulated invoice status.", "Invoice register", "No actual invoices, payments or payment information"]
};
const start = () => cases.map(record=>({...record}));
const money = cents => new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR"}).format(cents / 100);
const totals = rows => [rows.filter(r=>r.appointment!=="Cancelled").length,rows.filter(r=>r.record==="Open").length,rows.filter(r=>r.billing==="Unpaid").reduce((n,r)=>n+r.cents,0)];
function select(rows,view,status,query) {
  const q=query.trim().toLowerCase();
  return rows.filter(r=>(status==="All statuses"||r[field[view]]===status)&&[r.id,r.ref,r.invoice,r.type,r.desk].some(value=>value.toLowerCase().includes(q)));
}
function transition(row,view) {
  const f=field[view];
  if(f==="appointment") return {Scheduled:"Confirmed",Confirmed:"Completed"}[row[f]] || null;
  if(f==="billing") return row[f]==="Unpaid" ? "Settled" : null;
  return row[f]==="Open" ? "Archived" : null;
}
if (typeof module!=="undefined" && module.exports) module.exports={start,select,transition,totals};
if (typeof document!=="undefined") {
  const $=id=>document.getElementById(id);
  const add=(parent,tag,text,className) => {
    const node=document.createElement(tag);
    if(text!=null) node.textContent=text;
    if(className) node.className=className;
    parent.append(node);
    return node;
  };
  let records=start(), view="appointments", dialogRecord=null, noticeTimer=null;
  const status=$("status"), search=$("search"), dialog=$("dialog");
  function toast(text) {
    $("notice").textContent=text;
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>$("notice").textContent="",3500);
  }
  function option(value) { const node=document.createElement("option"); node.value=value; node.textContent=value; return node; }
  function refreshStatus(preserve) {
    const value=preserve ? status.value : "";
    const options=["All statuses", ...new Set(records.map(r=>r[field[view]]))];
    status.replaceChildren(...options.map(option));
    if(options.includes(value)) status.value=value;
  }
  function switchView(next) { view=next; search.value=""; refreshStatus(false); render(); }
  function columns(row) {
    if(view==="records") return [row.id,row.type,row.desk,row.record];
    if(view==="billing") return [row.invoice,row.id,money(row.cents),row.billing];
    return [row.ref,row.id,row.slot,row.appointment];
  }
  function headers() { return view==="records"?["Record","Visit type","Desk","Status"]:view==="billing"?["Invoice","Record","Sample amount","Status"]:["Appointment","Record","Time","Status"]; }
  function render() {
    const [title,blurb,section,caption]=views[view];
    $("crumb").textContent=$("heading").textContent=title;
    $("subheading").textContent=blurb;
    $("section-heading").textContent=section; $("section-caption").textContent=caption;
    document.querySelectorAll("[data-view]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.view===view)));
    const stat=$("stats"); stat.replaceChildren();
    const [scheduled,open,balance]=totals(records);
    for(const [label,value] of [["Non-cancelled appointments",scheduled],["Open records",open],["Outstanding demo balance",money(balance)]]) {
      const card=add(stat,"div",null,"stat");
      add(card,"p",label); add(card,"strong",value);
    }
    const table=$("table"); table.replaceChildren();
    const hrow=add(add(table,"thead"),"tr"); headers().forEach(heading=>{add(hrow,"th",heading).scope="col";});
    const body=add(table,"tbody"); const visible=select(records,view,status.value,search.value);
    if(!visible.length){const td=add(add(body,"tr"),"td","No matching entries. Try another ID or status.","empty");td.colSpan=4;}
    visible.forEach(row=>{
      const tr=add(body,"tr");
      const [reference,second,third,flag]=columns(row);
      const cell=add(tr,"td"); const button=add(cell,"button",reference,"record"); button.type="button";
      button.addEventListener("click",()=>openDialog(row.id));
      add(cell,"span","View details","id");
      add(tr,"td",second); add(tr,"td",third);
      add(add(tr,"td"),"span",flag,"tag "+flag.toLowerCase());
    });
    $("count").textContent=visible.length+" of "+records.length+" entries";
  }
  function openDialog(id) {
    dialogRecord=id;
    const row=records.find(r=>r.id===id);
    $("dialog-title").textContent=columns(row)[0];
    const body=$("dialog-body"); body.replaceChildren();
    const dl=add(body,"dl");
    const fields=view==="billing"?[["Record reference",row.id],["Demo amount",money(row.cents)],["Billing status",row.billing],["Processing","Disabled"]]:[["Record reference",row.id],["Visit type",row.type],["Desk",row.desk],["Status",row[field[view]]]];
    fields.forEach(([key,value])=>{const item=add(dl,"div");add(item,"dt",key);add(item,"dd",value);});
    add(body,"p","No clinical, identity or payment details are stored. This entry was generated for the portfolio demo.");
    const next=transition(row,view);
    if(next){
      const btn=add(body,"button","Simulate: "+next,"action");btn.type="button";
      btn.addEventListener("click",()=>{
        records=records.map(item=>item.id===dialogRecord?{...item,[field[view]]:next}:item);
        refreshStatus(true);render();dialog.close();toast("Demo status updated to "+next.toLowerCase()+".");
      });
    }
    dialog.showModal();$("close").focus();
  }
  document.querySelectorAll("[data-view]").forEach(btn=>btn.addEventListener("click",()=>switchView(btn.dataset.view)));
  document.querySelector(".brand").addEventListener("click",e=>{e.preventDefault();switchView("appointments");});
  search.addEventListener("input",render);status.addEventListener("change",render);
  $("close").addEventListener("click",()=>dialog.close());
  $("reset").addEventListener("click",()=>{records=start();switchView("appointments");toast("Demo reset to its original fictional data.");});
  switchView("appointments");
}
