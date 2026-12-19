import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://ghoazlvswjocuhzfbkzi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_vZikcjQp1nI1iMMt09MG6A_aHGMXsNL";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const gate = document.getElementById("authGate");
const form = document.getElementById("authForm");
const emailInput = document.getElementById("authEmail");
const message = document.getElementById("authMessage");
const submit = document.getElementById("authSubmit");
function say(text, isError=false){message.textContent=text;message.style.color=isError?"var(--bad)":"var(--ok)";}
function showApp(user){gate.hidden=true;const display=user.user_metadata?.display_name||user.email?.split("@")[0]||"there";const name=display.charAt(0).toUpperCase()+display.slice(1);const hi=document.getElementById("hiName");if(hi)hi.textContent=name;const av=document.getElementById("topAv");if(av)av.textContent=name.slice(0,2).toUpperCase();const pf=document.getElementById("pfName");if(pf)pf.textContent=name;const pfAv=document.getElementById("pfAv");if(pfAv)pfAv.textContent=name.slice(0,2).toUpperCase();window.fairshareSupabase=supabase;window.fairshareUser=user;window.dispatchEvent(new CustomEvent("fairshare:user",{detail:{displayName:name}}));}
async function ensureProfile(user){const displayName=user.user_metadata?.display_name||user.email?.split("@")[0]||"";const {error}=await supabase.from("profiles").upsert({id:user.id,display_name:displayName},{onConflict:"id",ignoreDuplicates:true});if(error)throw error;}
form.addEventListener("submit",async(event)=>{event.preventDefault();submit.disabled=true;say("Sending your sign-in link…");const {error}=await supabase.auth.signInWithOtp({email:emailInput.value.trim(),options:{emailRedirectTo:window.location.href}});submit.disabled=false;if(error)say(error.message,true);else say("Check your inbox. Open the link on this device to sign in.");});
supabase.auth.onAuthStateChange(async(_event,session)=>{if(!session?.user){gate.hidden=false;return;}try{await ensureProfile(session.user);showApp(session.user);}catch(error){gate.hidden=false;say("Signed in, but we couldn't load your profile: "+error.message,true);}});
const {data:{session},error}=await supabase.auth.getSession();if(error)say(error.message,true);if(session?.user){try{await ensureProfile(session.user);showApp(session.user);}catch(e){say("Couldn't load your profile: "+e.message,true);}}
