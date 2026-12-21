"use client";
import {useActionState, useState} from "react";
import {createPerspective} from "@/lib/perspectives/actions";
import {MediaAttachmentField} from "@/components/media-attachment-field";

const field="mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink";
const topics=["Human dignity and rights","Society and governance","Education and learning","Health and wellbeing","Work and economic life","Family and relationships","Culture and identity","Science and technology","Environment and future generations","Philosophy and meaning","Peace and conflict","Community and belonging"];
const programmes=[
 ["human_voice","Human Voice","lived_experience|Lived experience and personal perspectives","community_voice|Community voice and representation","displacement|Refugee and displacement experiences","intergenerational_dialogue|Intergenerational dialogue","public_deliberation|Public dialogue and deliberation","underrepresented_voices|Underrepresented and marginalised voices","civic_participation|Civic participation and shared decision-making"],
 ["human_memory","Human Memory","oral_history|Oral history and testimony","family_history|Family and genealogy history","community_history|Local and community history","cultural_heritage|Cultural heritage and traditions","displacement_records|Displacement and lost records","digital_preservation|Digital preservation and stewardship","historical_collections|Historical collections and archives"],
 ["human_life","Human Life","birth_registration|Birth registration and vital statistics","mortality|Mortality and causes of death","longevity|Longevity and ageing","demographic_change|Demographic change and population","preventable_mortality|Preventable mortality","health_inequity|Health inequality and access","vital_statistics|Vital-statistics methodology","maternal_child_health|Maternal and child health"],
 ["planet","Humanity and the Planet","climate|Climate change and adaptation","biodiversity|Biodiversity and ecosystems","pollution|Pollution and environmental health","water|Water security","food_resources|Food and resource security","community_resilience|Community resilience and local environmental knowledge","restoration|Conservation and ecological restoration"],
 ["human_knowledge","Human Knowledge","open_knowledge|Open and accessible knowledge","public_science|Public science and research literacy","interdisciplinary_research|Cross-disciplinary research","community_expert_dialogue|Community knowledge and expert dialogue","knowledge_stewardship|Knowledge stewardship","research_methods|Research methods and evidence literacy"],
 ["human_cooperation","Human Cooperation","ethical_partnerships|Ethical partnerships","institutional_collaboration|Institutional collaboration","research_governance|Research and data governance","capacity_building|Capacity building and shared capability","oversight|Independent oversight and accountability","community_partnerships|Community-led partnerships"],
 ["human_future","Human Future","future_generations|Future generations and long-term wellbeing","technology_agency|Technology, AI and human agency","institutional_continuity|Institutional continuity and stewardship","long_term_development|Long-term human development","future_technology_governance|Governance of emerging technologies","intergenerational_equity|Intergenerational equity and responsibility"]
] as const;

export function PerspectiveComposer(){
 const [message,action,pending]=useActionState(createPerspective,"");
 const [mediaBusy,setMediaBusy]=useState(false);
 const [programme,setProgramme]=useState("human_voice");
 const selected=programmes.find(item=>item[0]===programme)??programmes[0];
 return <form action={action} className="mt-8 space-y-5 border-t border-line pt-8">
  <h2 className="text-2xl text-navy">Create a contribution</h2>
  <label className="block text-sm text-navy">Contribution type<select name="type" className={field}><option value="reflection">Reflection or experience</option><option value="question">Question</option><option value="idea">Idea</option><option value="proposal">Proposal</option></select></label>
  <label className="block text-sm text-navy">Programme<select name="programme" value={programme} onChange={event=>setProgramme(event.target.value)} className={field}>{programmes.map(item=><option key={item[0]} value={item[0]}>{item[1]}</option>)}</select></label>
  <label className="block text-sm text-navy">Specific area<select name="subcategory" className={field}>{selected.slice(2).map(item=>{const [key,label]=item.split("|");return <option key={key} value={key}>{label}</option>;})}</select></label>
  <label className="block text-sm text-navy">Title<input name="title" required minLength={3} maxLength={180} className={field}/></label>
  <label className="block text-sm text-navy">Your contribution<textarea name="body" required minLength={20} maxLength={20000} rows={9} className="mt-2 w-full border border-line bg-white p-3 text-ink"/></label>
  <label className="block text-sm text-navy">Additional topic<select name="topic" className={field}>{topics.map(topic=><option key={topic}>{topic}</option>)}</select></label>
  <fieldset className="border border-line p-4"><legend className="px-2 text-sm font-medium text-navy">Who can see this?</legend>
   <label className="flex gap-3 py-2 text-sm"><input type="radio" name="visibility" value="private" defaultChecked/><span><strong>Only me</strong><span className="block text-slate">Saved privately in your account.</span></span></label>
   <label className="flex gap-3 py-2 text-sm"><input type="radio" name="visibility" value="public"/><span><strong>Submit for Human Perspectives</strong><span className="block text-slate">A member of the ZAKYRON team reviews it before publication.</span></span></label>
  </fieldset>
  <label className="block text-sm text-navy">Public display name<input name="displayName" maxLength={120} className={field} placeholder="A name or pseudonym"/></label>
  <label className="flex items-start gap-3 text-sm leading-relaxed"><input type="checkbox" name="confirmPublic" value="yes" className="mt-1"/><span>I understand that publication is subject to human review. Publication does not grant research permission or AI model-training permission.</span></label>
  <label className="flex items-start gap-3 text-sm leading-relaxed"><input type="checkbox" name="humanAuthorship" value="yes" className="mt-1"/><span>I confirm that this contribution is my own human-authored work and is not AI-generated. I understand that ZAKYRON does not publish AI-generated submissions.</span></label>
  <p className="text-xs leading-relaxed text-slate">Private is the default. Do not include another person&apos;s private information without permission. The authorship confirmation is required for public submissions.</p>
  <MediaAttachmentField parentType="perspective_contribution" title="Add supporting media" help="Include material that helps explain your contribution. Supporting media is subject to the same human review and privacy requirements." formPending={pending} submissionMessage={message} onBusyChange={setMediaBusy}/>
  <button type="submit" disabled={pending||mediaBusy} className="min-h-12 bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending?"Saving…":"Save contribution"}</button>{message?<p role="status" className="text-sm">{message}</p>:null}
 </form>;
}
