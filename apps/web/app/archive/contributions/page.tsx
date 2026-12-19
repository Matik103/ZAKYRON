import type {Metadata} from "next";
import Link from "next/link";
import {redirect} from "next/navigation";
import {PerspectiveComposer} from "@/components/perspective-composer";
import {createSupabaseServerClient,currentUser} from "@/lib/supabase/server";
export const metadata:Metadata={title:"My Contributions",description:"Create and manage private contributions or submit a perspective for public review."};
export default async function ContributionsPage(){
 const user=await currentUser(); if(!user)redirect("/account/sign-in?next=/archive/contributions");
 const supabase=await createSupabaseServerClient();
 const {data}=supabase?await supabase.from("perspective_contributions").select("id,contribution_type,title,topic,visibility,moderation_status,updated_at").eq("owner_user_id",user.id).order("updated_at",{ascending:false}):{data:[]};
 return <main><p className="text-sm tracking-[0.14em] text-gold-deep">Your account</p><h1 className="mt-3 text-4xl text-navy">My Contributions</h1><p className="mt-4 max-w-2xl leading-relaxed">Preserve a thought, experience, question or idea. Contributions remain private unless you explicitly submit them for public review.</p>
 <Link href="/perspectives" className="mt-6 inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">Explore Human Perspectives</Link>
 <section className="mt-10"><h2 className="text-2xl text-navy">Your contributions</h2>{data?.length?<ul className="mt-4 divide-y divide-line border-y border-line">{data.map(x=><li key={x.id} className="py-4"><p className="text-xs uppercase tracking-wider text-gold-deep">{x.contribution_type} · {x.topic}</p><h3 className="mt-1 text-lg text-navy">{x.title}</h3><p className="mt-1 text-xs text-slate">{x.visibility==="private"?"Only me":"Public submission"} · {x.moderation_status.replace("_"," ")}</p></li>)}</ul>:<p className="mt-4 text-sm text-slate">You have not created any contributions yet.</p>}</section><PerspectiveComposer/></main>;
}