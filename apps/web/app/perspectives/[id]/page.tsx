import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {createSupabaseServerClient} from "@/lib/supabase/server";
export const metadata:Metadata={title:"Perspective"};
export default async function PerspectiveDetail({params}:{params:Promise<{id:string}>}){
 const {id}=await params; const supabase=await createSupabaseServerClient(); if(!supabase)notFound();
 const {data}=await supabase.from("perspective_contributions").select("id,contribution_type,title,body,topic,public_display_name").eq("id",id).eq("visibility","public").eq("moderation_status","published").maybeSingle();
 if(!data)notFound();
 return <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16"><Link href="/perspectives" className="text-sm text-navy underline decoration-gold underline-offset-4">← Human Perspectives</Link><p className="mt-10 text-xs uppercase tracking-wider text-gold-deep">{data.contribution_type} · {data.topic}</p><h1 className="mt-3 text-4xl text-navy">{data.title}</h1><p className="mt-4 text-sm text-slate">Shared by {data.public_display_name||"A ZAKYRON contributor"}</p><article className="mt-10 whitespace-pre-wrap border-t border-line pt-8 text-base leading-8">{data.body}</article><p className="mt-12 border-t border-line pt-6 text-sm text-slate">Public contribution by its author. Publication does not imply ZAKYRON endorsement or research permission.</p></main>;
}