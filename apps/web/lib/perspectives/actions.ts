"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createSupabaseServerClient,currentUser} from "@/lib/supabase/server";
import {attachArchiveMediaToParent,discardUnattachedArchiveMedia} from "@/lib/archive/media-actions";

const TYPES=["reflection","question","idea","proposal"] as const;
const TOPICS=["Human dignity and rights","Society and governance","Education and learning","Health and wellbeing","Work and economic life","Family and relationships","Culture and identity","Science and technology","Environment and future generations","Philosophy and meaning","Peace and conflict","Community and belonging"] as const;
const CATEGORIES:Record<string,string[]> = {
 human_voice:["lived_experience","community_voice","displacement","intergenerational_dialogue","public_deliberation","underrepresented_voices","civic_participation"],
 human_memory:["oral_history","family_history","community_history","cultural_heritage","displacement_records","digital_preservation","historical_collections"],
 human_life:["birth_registration","mortality","longevity","demographic_change","preventable_mortality","health_inequity","vital_statistics","maternal_child_health"],
 planet:["climate","biodiversity","pollution","water","food_resources","community_resilience","restoration"],
 human_knowledge:["open_knowledge","public_science","interdisciplinary_research","community_expert_dialogue","knowledge_stewardship","research_methods"],
 human_cooperation:["ethical_partnerships","institutional_collaboration","research_governance","capacity_building","oversight","community_partnerships"],
 human_future:["future_generations","technology_agency","institutional_continuity","long_term_development","future_technology_governance","intergenerational_equity"]
};
const value=(entry:FormDataEntryValue|null,max:number)=>String(entry??"").trim().slice(0,max);

export async function createPerspective(_state:string,formData:FormData):Promise<string>{
 const user=await currentUser();
 if(!user)redirect("/account/sign-in?next=/archive/contributions");
 const supabase=await createSupabaseServerClient();
 if(!supabase){await discardUnattachedArchiveMedia(formData.get("mediaAttachments"));return "The contribution service is unavailable.";}
 const type=value(formData.get("type"),20),title=value(formData.get("title"),180),body=value(formData.get("body"),20000);
 const topic=value(formData.get("topic"),100),visibility=value(formData.get("visibility"),20);
 const displayName=value(formData.get("displayName"),120),programme=value(formData.get("programme"),40);
 const subcategory=value(formData.get("subcategory"),60);
 const cleanup=()=>discardUnattachedArchiveMedia(formData.get("mediaAttachments"));
 if(!TYPES.includes(type as typeof TYPES[number])){await cleanup();return "Choose a valid contribution type.";}
 if(title.length<3||body.length<20){await cleanup();return "Add a title and at least 20 characters of context.";}
 if(!TOPICS.includes(topic as typeof TOPICS[number])){await cleanup();return "Choose a valid topic.";}
 if(visibility!=="private"&&visibility!=="public"){await cleanup();return "Choose a valid visibility.";}
 if(!CATEGORIES[programme]?.includes(subcategory)){await cleanup();return "Choose a valid programme and subcategory.";}
 if(visibility==="public"&&formData.get("confirmPublic")!=="yes"){await cleanup();return "Confirm the public submission notice.";}
 if(visibility==="public"&&formData.get("humanAuthorship")!=="yes"){await cleanup();return "Confirm that your submission is human-authored and not AI-generated.";}
 const publicSubmission=visibility==="public";
 const {data,error}=await supabase.from("perspective_contributions").insert({
  owner_user_id:user.id,contribution_type:type,title,body,topic,programme_key:programme,subcategory_key:subcategory,
  visibility,moderation_status:publicSubmission?"pending_review":"draft",
  public_display_name:publicSubmission?(displayName||"A ZAKYRON contributor"):null,
  publication_notice_version:publicSubmission?"human-perspectives-publication-v1":null,
  publication_confirmed_at:publicSubmission?new Date().toISOString():null,
  human_authorship_attested:publicSubmission,
  authorship_notice_version:publicSubmission?"human-authorship-v1":null,
  authorship_attested_at:publicSubmission?new Date().toISOString():null
 }).select("id").single();
 if(error||!data){await cleanup();return "Your contribution could not be saved. Please try again.";}
 const media=await attachArchiveMediaToParent("perspective_contribution",data.id,formData.get("mediaAttachments"));
 revalidatePath("/archive/contributions");revalidatePath("/perspectives");
 if(media.error)return `Your contribution was saved. ${media.error}`;
 const saved=publicSubmission?"Submitted for human review. It will not appear publicly until approved.":"Your private draft has been saved.";
 return media.attached>0?`${saved} Media attached privately.`:saved;
}

export async function moderatePerspective(formData:FormData){
 const user=await currentUser();
 if(user?.app_metadata?.zakyron_moderator!==true)redirect("/perspectives");
 const id=value(formData.get("id"),80),decision=value(formData.get("decision"),20);
 const reason=value(formData.get("reason"),2000);
 if(!id||!["published","returned","hidden","removed"].includes(decision))redirect("/perspectives/moderation");
 if(reason.length<3)redirect("/perspectives/moderation?error=reason-required");
 const supabase=await createSupabaseServerClient();
 if(!supabase)redirect("/perspectives/moderation?error=unavailable");
 const {error}=await supabase.from("perspective_contributions").update({
  moderation_status:decision,
  moderation_reason:reason,
  ...(decision==="published"?{visibility:"public",published_at:new Date().toISOString()}: {})
 }).eq("id",id).eq("visibility","public").eq("moderation_status","pending_review");
 if(error)redirect("/perspectives/moderation?error=decision-failed");
 revalidatePath("/perspectives");revalidatePath("/perspectives/moderation");
 redirect("/perspectives/moderation?notice=updated");
}
