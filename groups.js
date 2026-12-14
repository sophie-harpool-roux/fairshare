import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://ghoazlvswjocuhzfbkzi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_vZikcjQp1nI1iMMt09MG6A_aHGMXsNL";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = (id) => document.getElementById(id);
const form = $("createGroupForm");
const list = $("realGroupsList");
const status = $("realGroupsStatus");
const showButton = $("showCreateGroup");
const saveButton = $("saveRealGroup");
const joinForm = $("joinGroupForm");
const joinButton = $("joinGroupButton");

function message(text, error = false) {
  status.textContent = text;
  status.style.color = error ? "var(--bad)" : "var(--muted)";
}

function makeInviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, byte => alphabet[byte % alphabet.length]).join("");
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function loadGroups() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  message("Loading your groups…");
  const { data: memberships, error: membershipError } = await supabase
    .from("group_members")
    .select("group_id")
    .eq("user_id", user.id);
  if (membershipError) {
    message("Couldn't load your groups: " + membershipError.message, true);
    return;
  }
  const ids = [...new Set((memberships || []).map(row => row.group_id))];
  list.replaceChildren();
  if (!ids.length) {
    message("You haven't created or joined a group yet.");
    return;
  }
  const { data: groups, error } = await supabase
    .from("groups")
    .select("id,name,kind,invite_code,created_at")
    .in("id", ids)
    .order("created_at", { ascending: false });
  if (error) {
    message("Couldn't load your groups: " + error.message, true);
    return;
  }
  const { data: members } = await supabase
    .from("group_members")
    .select("group_id,user_id")
    .in("group_id", ids);
  const counts = {};
  (members || []).forEach(row => counts[row.group_id] = (counts[row.group_id] || 0) + 1);
  (groups || []).forEach(group => {
    const card = el("article");
    card.style.cssText = "border:1px solid var(--line);background:var(--surface);border-radius:14px;padding:16px;cursor:pointer";
    card.setAttribute("role", "button");
    card.tabIndex = 0;
    const openGroup = () => {
      // Navigate here, in the same module that owns the clickable group card.
      // This makes the screen change independent of the expenses module event listener.
      document.querySelectorAll(".screen").forEach(node => { node.hidden = node.id !== "scr-trip"; });
      const expenseScreen = document.getElementById("scr-trip");
      if (expenseScreen) expenseScreen.hidden = false;
      window.scrollTo(0, 0);
      window.dispatchEvent(new CustomEvent("fairshare:open-group", { detail: { groupId: group.id } }));
    };
    card.addEventListener("click", openGroup);
    card.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openGroup(); } });
    const title = el("h3", "", group.name);
    title.style.cssText = "font-size:19px;margin:0 0 5px";
    const meta = el("p", "small", (group.kind || "group") + " · " + (counts[group.id] || 1) + " member" + ((counts[group.id] || 1) === 1 ? "" : "s"));
    meta.style.margin = "0 0 12px";
    const code = el("p", "small", "Invite code: " + group.invite_code);
    code.style.cssText = "margin:0 0 10px;overflow-wrap:anywhere";
    const inviteUrl = new URL("/", window.location.origin);
    inviteUrl.searchParams.set("invite", group.invite_code);
    const copy = el("button", "btn", "Copy invite link");
    copy.type = "button";
    copy.addEventListener("click", async event => {
      event.stopPropagation();
      try {
        await navigator.clipboard.writeText(inviteUrl.toString());
        copy.textContent = "Copied";
      } catch {
        message("Couldn't copy automatically. Select the invite code to copy it.");
      }
    });
    card.append(title, meta, code, copy);
    list.append(card);
  });
  // Hide prototype dashboard cards so users only interact with real groups.
  document.querySelector("#stats")?.setAttribute("hidden", "");
  document.querySelector(".dgrid")?.setAttribute("hidden", "");
  document.querySelector("#scr-dash .h2b")?.setAttribute("hidden", "");
  document.querySelector("#act")?.setAttribute("hidden", "");
  message(groups?.length ? "Your groups are saved to your account. Select a group to open it." : "No groups found.");
}


joinForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const invite = $("joinInviteCode").value.trim().toUpperCase();
  if (!invite) return;
  joinButton.disabled = true;
  message("Joining group…");
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw userError || new Error("Please sign in before joining a group.");
    const { error } = await supabase.rpc("join_group_by_invite", { invite });
    if (error) throw error;
    $("joinInviteCode").value = "";
    const url = new URL(window.location.href);
    url.searchParams.delete("invite");
    window.history.replaceState({}, "", url);
    message("You have joined the group.");
    await loadGroups();
  } catch (error) {
    message("Could not join the group: " + error.message, true);
  } finally {
    joinButton.disabled = false;
  }
});

showButton?.addEventListener("click", () => {
  form.hidden = !form.hidden;
  if (!form.hidden) $("realGroupName").focus();
});
$("cancelCreateGroup")?.addEventListener("click", () => {
  form.reset();
  form.hidden = true;
  message("");
});

form?.addEventListener("submit", async event => {
  event.preventDefault();
  const name = $("realGroupName").value.trim();
  const kind = $("realGroupKind").value;
  if (!name) return;
  saveButton.disabled = true;
  message("Creating your group…");
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw userError || new Error("Please sign in again.");
    const { error } = await supabase.from("groups").insert({
      name,
      kind,
      created_by: user.id,
      invite_code: makeInviteCode()
    });
    if (error) throw error;
    form.reset();
    form.hidden = true;
    message("Group created.");
    await loadGroups();
  } catch (error) {
    message("Couldn't create the group: " + error.message, true);
  } finally {
    saveButton.disabled = false;
  }
});

const inviteFromUrl = new URLSearchParams(window.location.search).get("invite");
if (inviteFromUrl && $("joinInviteCode")) $("joinInviteCode").value = inviteFromUrl.toUpperCase();
const { data: { session } } = await supabase.auth.getSession();
if (session?.user) await loadGroups();
supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user) loadGroups();
  else {
    list?.replaceChildren();
    message("Sign in to see your groups.");
  }
});
