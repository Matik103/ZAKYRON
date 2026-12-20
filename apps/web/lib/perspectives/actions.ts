"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient,currentUser } from "@/lib/supabase/server";
import { attachArchiveMediaToParent, discardUnattachedArchiveMedia } from "@/lib/archive/media-actions";
const TYPES=["reflection","question","idea","proposal"] as const;
const TOPICS=["Human dignity and rights","Society and governance","Education and learning","Health and wellbeing","Work and economic life","Family and relationships","Culture and identity","Science and technology","Environment and future generations","Philosophy and meaning","Peace and conflict","Community and belonging"] as const;
const value=(v:FormDataEntryValue|null,max:number)=>String(v??"").trim().slice(0,max);
export async function createPerspective(_state:string,formData:FormData):Promise<string>{
 const user=await currentUser(); if(!user) redirect("/account/sign-in?next=/archive/contributions");
 const supabase=await createSupabaseServerClient(); if(!supabase){await discardUnattachedArchiveMedia(formData.get("mediaAttachments"));return "The contribution service is unavailable.";}
 const type=value(formData.get("type"),20),title=value(formData.get("title"),180),body=value(formData.get("body"),20000),topic=value(formData.get("topic"),100),visibility=value(formData.get("visibility"),20),displayName=value(formData.get("displayName"),120);
 if(!TYPES.includes(type as typeof TYPES[number])){await discardUnattachedArchiveMedia(formData.get("mediaAttachments"));return "Choose a valid contribution type.";}
 if(title.length<3||body.length<20){await discardUnattachedArchiveMedia(formData.get("mediaAttachments"));return "Add a title and at least 20 characters of context.";}
 if(!TOPICS.includes(topic as typeof TOPICS[number])){await discardUnattachedArchiveMedia(formData.get("mediaAttachments"));return "Choose a valid topic.";}
 if(visibility!=="private"&&visibility!=="public"){await discardUnattachedArchiveMedia(formData.get("mediaAttachments"));return "Choose a valid visibility.";}
 if(visibility==="public"&&formData.get("confirmPublic")!=="yes"){await discardUnattachedArchiveMedia(formData.get("mediaAttachments"));return "Confirm your public submission.";}
 const {data,error}=await supabase.from("perspective_contributions").insert({owner_user_id:user.id,contribution_type:type,title,body,topic,visibility,moderation_status:visibility==="public"?"pending_review":"draft",public_display_name:visibility==="public"?(displayName||"A ZAKYRON contributor"):null,publication_notice_version:visibility==="public"?"human-perspectives-publication-v1":null,publication_confirmed_at:visibility==="public"?new Date().toISOString():null}).select("id").single();
 if(error||!data){await discardUnattachedArchiveMedia(formData.get("mediaAttachments"));return "Your contribution could not be saved. Please try again.";}
 const media=await attachArchiveMediaToParent("perspective_contribution",data.id,formData.get("mediaAttachments"));
 revalidatePath("/archive/contributions"); revalidatePath("/perspectives");
 if(media.error)return `Your contribution was saved. ${media.error}`;
 const saved=visibility==="public"?"Submitted for human review. It will not appear publicly until approved.":"Your private draft has been saved.";
 return media.attached>0?`${saved} Media attached privately.`:saved;
}
export async function moderatePerspective(formData:FormData){
 const user=await currentUser(); if(user?.app_metadata?.zakyron_moderator!==true)redirect("/perspectives");
 const id=value(formData.get("id"),80),decision=value(formData.get("decision"),20);
 if(!id||!["published","returned","hidden","removed"].includes(decision))redirect("/perspectives/moderation");
 const supabase=await createSupabaseServerClient(); if(!supabase)redirect("/perspectives/moderation?error=unavailable");
 await supabase.from("perspective_contributions").update({moderation_status:decision,...(decision==="published"?{visibility:"public",published_at:new Date().toISOString()}:{})}).eq("id",id).eq("visibility","public").eq("moderation_status","pending_review");
 revalidatePath("/perspectives"); revalidatePath("/perspectives/moderation"); redirect("/perspectives/moderation?notice=updated");
}
