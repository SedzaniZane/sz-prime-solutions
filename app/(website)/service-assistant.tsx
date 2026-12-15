"use client";
import Link from "next/link";
import { useState, useRef, useEffect, type FormEvent } from "react";
import { services, type ServiceSlug } from "./services/catalog";

const topics = [
  ["Cleaning","cleaning",/clean|maid|housekeep/],
  ["Moving","relocations",/moving|relocat|transport|pickup/],
  ["Accommodation","accommodation",/accommodation|rent|landlord|flat/],
  ["Facilities","facilities",/facilit|maintenance|property management/],
  ["Find a provider","plug-connect",/provider|plug.connect|contractor/],
  ["Technology","tech-hub",/technolog|website|software|automation|dashboard|app\b/],
  ["Business support","business-support",/business support|business process|administration/],
] as const;
type Reply = { text: string; link?: { href: string; label: string }; choices?: string[] };
type Message = Reply & { role: "user" | "assistant" };
const initial: Message = {role:"assistant",text:"Hello! Welcome to SZ Prime Solutions. I’m your automated assistant. Tell me what you need help with.",choices:["Request a quote","My requests","Billing enquiry","Our services"]};
const labels = topics.map(t=>t[0]);
const contact = {href:"/contact?channel=message",label:"Contact our team"};
const account = {href:"/account",label:"Open my account"};
const quote = (slug: ServiceSlug) => ({href:"/contact?service="+slug,label:"Request a quote"});

export default function ServiceAssistant() {
  const [open,setOpen] = useState(false);
  const [messages,setMessages] = useState<Message[]>([initial]);
  const [draft,setDraft] = useState("");
  const [service,setService] = useState<ServiceSlug | null>(null);
  const [step,setStep] = useState<"idle"|"details"|"location"|"date">("idle");
  const [misses,setMisses] = useState(0);
  const launcher=useRef<HTMLButtonElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const log=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(open && log.current) log.current.scrollTop=log.current.scrollHeight;},[messages,open]);
  function close(){setOpen(false);launcher.current?.focus();}
  function reset(){setMessages([initial]);setDraft("");setService(null);setStep("idle");setMisses(0);}
  function send(raw:string){
    const value=raw.trim().slice(0,500); if(!value)return;
    const q=value.toLowerCase();
    let reply:Reply;
    const match=topics.find(t=>t[2].test(q));
    const chosen=match ? services.find(s=>s.slug===match[1]) : undefined;
    if (/\b(human|agent|consultant|complaint)\b|speak to|contact our team/.test(q)){
      reply={text:"I can direct you to our team. This opens our contact options; it does not connect a live agent inside this chat.",link:contact};setStep("idle");
    } else if (/not helpful|didn.t help|still need help/.test(q)){
      reply={text:"Sorry I couldn't resolve that. Our team can assist with your enquiry.",link:contact};setStep("idle");
    } else if (/^(yes|thanks|thank you|resolved|helpful)[!. ]*$/.test(q)){
      reply={text:"Glad I could help. Is there anything else you need?",choices:initial.choices};setStep("idle");
    } else if (/my requests|track|request status|invoice|receipt|billing|payment/.test(q)){
      reply={text:"For existing requests and available invoice summaries, sign in securely to your account. I cannot access private records or confirm payments in this chat.",link:account,choices:["Speak to our team","That helped"]};setStep("idle");
    } else if (chosen && (step==="idle" || /^(cleaning|moving|accommodation|facilities|find a provider|technology|business support)$/.test(q))){
      setService(chosen.slug);setStep("details");setMisses(0);
      reply={text:chosen.detail+" "+chosen.preparation,link:quote(chosen.slug),choices:chosen.slug==="cleaning"?["Apartment","House","Commercial property"]:["Continue to quotation","Speak to our team"]};
    } else if (/price|cost|how much|availability|available/.test(q)){
      reply={text:"Pricing and availability depend on your requirements. We do not confirm either automatically. "+(service?"You can request a personalised quote.":"Which service are you interested in?"),...(service?{link:quote(service)}:{choices:labels})};
    } else if (q==="continue to quotation" && service){
      reply={text:"Use our secure enquiry form to enter your requirements. Our team will confirm the quote and availability. Details typed here are not transferred automatically.",link:quote(service)};setStep("idle");
    } else if (service && step==="details"){
      setStep("location");reply={text:"Thank you. Which suburb or town is the service needed in? Please avoid sharing your full address here."};
    } else if (service && step==="location"){
      setStep("date");reply={text:"What is your preferred date or timeframe?"};
    } else if (service && step==="date"){
      setStep("idle");reply={text:"Thanks. To submit your enquiry, enter those details in the service quotation form. Nothing has been booked or sent yet.",link:quote(service),choices:["Speak to our team","That helped"]};
    } else if (/quote|services|what do you offer/.test(q)){
      setStep("idle");reply={text:"Which of our seven service areas can we help you with?",choices:labels};
    } else {
      setMisses(misses+1);
      reply=misses>=1?{text:"I’m not able to answer that reliably. Our team can help, or you can choose a service.",link:contact,choices:labels}:{text:"Could you tell me a little more? I can help with services, quotations, existing requests or billing.",choices:initial.choices};
    }
    const userMessage: Message = {role:"user",text:value};
    const assistantMessage: Message = {role:"assistant",...reply};
    setMessages(old=>[...old,userMessage,assistantMessage].slice(-40));setDraft("");
  }
  const last=messages[messages.length-1];
  return <aside className="sz-assistant" aria-label="SZ Prime service assistant" onKeyDown={e=>{if(e.key==="Escape"&&open)close();}}>
    {open&&<section className="sz-assistant-panel sz-chat-v2" id="sz-assistant-panel" aria-labelledby="sz-assistant-heading">
      <header className="sz-assistant-header"><div><h2 id="sz-assistant-heading" tabIndex={-1} ref={heading}>SZ Prime Assistant</h2><small>Automated service support</small></div><button type="button" onClick={reset} aria-label="Start new chat">Reset</button><button type="button" onClick={close} aria-label="Close assistant">×</button></header>
      <div className="sz-chat-log" role="log" aria-live="polite" ref={log}>
        {messages.map((m,i)=><div key={i} className={"sz-chat-bubble sz-chat-"+m.role}><span className="sz-chat-speaker">{m.role==="user"?"You":"SZ Prime"}</span><p>{m.text}</p>{m.link&&<Link href={m.link.href} onClick={close}>{m.link.label}</Link>}</div>)}
      </div>
      <div className="sz-chat-controls">
        <div className="sz-assistant-topics" aria-label="Suggested replies">{last.choices?.map(t=><button key={t} type="button" onClick={()=>send(t)}>{t}</button>)}</div>
        <form className="sz-chat-form" onSubmit={(e:FormEvent)=>{e.preventDefault();send(draft);}}><input aria-label="Your message" placeholder="Type your message…" value={draft} maxLength={500} onChange={e=>setDraft(e.target.value)}/><button type="submit" disabled={!draft.trim()}>Send</button></form>
        <small>Chat stays in this page session. Do not share sensitive information. <Link href="/privacy" onClick={close}>Privacy</Link> · <button className="sz-chat-human" type="button" onClick={()=>send("Speak to our team")}>Human support</button></small>
      </div>
    </section>}
    <button ref={launcher} type="button" className="sz-assistant-launcher" aria-expanded={open} aria-controls={open?"sz-assistant-panel":undefined} onClick={()=>{if(open)close();else{setOpen(true);requestAnimationFrame(()=>heading.current?.focus());}}}>{open?"Close help":"Chat with us"}</button>
  </aside>;
}
