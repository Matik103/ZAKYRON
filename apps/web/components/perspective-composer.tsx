"use client";
import {useActionState, useState} from "react";
import {createPerspective} from "@/lib/perspectives/actions";
import { MediaAttachmentField } from "@/components/media-attachment-field";
const field="mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink";
const topics=["Human dignity and rights","Society and governance","Education and learning","Health and wellbeing","Work and economic life","Family and relationships","Culture and identity","Science and technology","Environment and future generations","Philosophy and meaning","Peace and conflict","Community and belonging"];
export function PerspectiveComposer(){
 const [message,action,pending]=useActionState(createPerspective,"");
 const [mediaBusy,setMediaBusy]=useState(false);
 return <form action={action} className="mt-8 space-y-5 border-t border-line pt-8">
 <h2 className="text-2xl text-navy">Create a contribution</h2>
 <label className="block text-sm text-navy">Contribution type<select name="type" className={field}><option value="reflection">Reflection or experience</option><option value="question">Question</option><option value="idea">Idea</option><option value="proposal">Proposal</option></select></label>
 <label className="block text-sm text-navy">Title<input name="title" required minLength={3} maxLength={180} className={field}/></label>
 <label className="block text-sm text-navy">Your contribution<textarea name="body" required minLength={20} maxLength={20000} rows={9} className="mt-2 w-full border border-line bg-white p-3 text-ink"/></label>
 <label className="block text-sm text-navy">Topic<select name="topic" className={field}>{topics.map(t=><option key={t}>{t}</option>)}</select></label>
 <fieldset className="border border-line p-4"><legend className="px-2 text-sm font-medium text-navy">Who can see this?</legend>
 <label className="flex gap-3 py-2 text-sm"><input type="radio" name="visibility" value="private" defaultChecked/><span><strong>Only me</strong><span className="block text-slate">Saved privately in your account.</span></span></label>
 <label className="flex gap-3 py-2 text-sm"><input type="radio" name="visibility" value="public"/><span><strong>Submit for Human Perspectives</strong><span className="block text-slate">Reviewed by a person; not public until approved.</span></span></label></fieldset>
 <label className="block text-sm text-navy">Public display name<input name="displayName" maxLength={120} className={field} placeholder="A name or pseudonym"/></label>
 <label className="flex items-start gap-3 text-sm leading-relaxed"><input type="checkbox" name="confirmPublic" value="yes" className="mt-1"/><span>I understand that public submissions are reviewed first. Publication does not grant research permission or AI model-training permission.</span></label>
 <p className="text-xs leading-relaxed text-slate">Private is the default. Do not include another person&apos;s private information without permission.</p>
 <MediaAttachmentField parentType="perspective_contribution" title="Add supporting media" help="Include photographs, audio, video or documents that help explain your contribution. Public submissions are still reviewed before publication." formPending={pending} submissionMessage={message} onBusyChange={setMediaBusy} />
 <button type="submit" disabled={pending||mediaBusy} className="min-h-12 bg-navy px-6 text-sm text-ivory disabled:opacity-60">{pending?"Saving…":"Save contribution"}</button>{message?<p role="status" className="text-sm">{message}</p>:null}
 </form>;
}