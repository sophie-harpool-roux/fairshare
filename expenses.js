import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://ghoazlvswjocuhzfbkzi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_vZikcjQp1nI1iMMt09MG6A_aHGMXsNL";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = id => document.getElementById(id);

const screen = $("scr-trip");
if (screen) {
  // Keep the prototype available in the source, but don't show fake data in the live trip screen.
  ["tripH"].forEach(id => { const node = $(id); if (node) node.textContent = "Group expenses"; });
  const oldGroup = screen.querySelector("[data-grp]");
  if (oldGroup) oldGroup.hidden = true;
  ["tripA", "tripB", "tripExp", "tripSet"].forEach(id => { const node = $(id); if (node) node.hidden = true; });

  const panel = document.createElement("section");
  panel.className = "panel";
  panel.innerHTML = `
    <h2>Expenses</h2>
    <p class="sub">Add an expense to a group and choose who shares it. Saved expenses stay with the group.</p>
    <label class="small" for="realExpenseGroup">Group</label>
    <select id="realExpenseGroup" style="display:block;width:100%;max-width:440px;padding:10px;border:1px solid var(--line);border-radius:10px;margin:5px 0 14px"></select>
    <section style="margin:12px 0 18px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--bg)">
      <h3 style="font-size:18px">My sharing preferences</h3>
      <p class="small">Fairshare uses these preferences to suggest who should be excluded from matching receipt items. You can always change every suggestion before saving.</p>
      <div id="dietPreferenceOptions" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px"></div>
      <div id="dietPreferenceStatus" class="small" role="status" aria-live="polite" style="margin-top:8px"></div>
    </section>
    <form id="realExpenseForm">
      <h3 style="margin:12px 0 6px">Scan a receipt</h3>
      <p class="small">Upload a receipt photo. When AI extraction is enabled, the image is sent to Anthropic Claude to read the receipt. Use test receipts and remove payment-card details.</p>
      <label class="small" for="receiptPhoto">Receipt photo</label>
      <input id="receiptPhoto" type="file" accept="image/*" capture="environment" style="display:block;margin:6px 0 12px">
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" id="readReceiptPhoto" type="button">Read photo</button>
      </div>
      <label class="small" for="receiptText" style="display:block;margin-top:14px">Or paste the receipt text</label>
      <textarea id="receiptText" rows="7" placeholder="Example:&#10;Burger ........ 18.00&#10;Fries .......... 8.00&#10;Subtotal ...... 26.00&#10;Tax ............ 2.08&#10;Tip ............ 5.00&#10;Total ......... 33.08" style="display:block;width:100%;padding:10px;border:1px solid var(--line);border-radius:10px;margin-top:5px"></textarea>
      <button class="btn" id="parseReceiptText" type="button" style="margin-top:8px">Read pasted text</button>
      <div id="receiptReadStatus" class="small" role="status" aria-live="polite" style="margin-top:8px"></div>
      <div id="receiptReview" hidden style="margin-top:18px">
        <h3 style="font-size:20px">Review receipt items</h3>
        <p class="small">Check the names and prices. Fairshare preselects people based on saved preferences, then you can adjust every item. Preference matches are shown beside names.</p>
        <label style="display:block;margin-top:12px">Expense name<input id="receiptTitle" type="text" maxlength="100" required placeholder="Dinner at Harbor Table" style="display:block;width:100%;padding:9px;border:1px solid var(--line);border-radius:8px;margin-top:4px"></label>
        <div id="receiptItems" style="margin-top:12px"></div>
        <button class="btn" id="addReceiptItem" type="button" style="margin-top:8px">Add item</button>
        <div class="hgrid" style="margin-top:14px">
          <label>Tax ($)<input id="receiptTax" type="number" min="0" step="0.01" value="0.00"></label>
          <label>Tip ($)<input id="receiptTip" type="number" min="0" step="0.01" value="0.00"></label>
          <label>Paid by<select id="realExpensePayer" required></select></label>
        </div>
        <p class="small" style="margin-top:10px">Tax and tip are split proportionally based on each person's claimed items.</p>
        <div id="receiptTotal" style="font-weight:700;margin-top:10px"></div>
        <div id="realExpenseStatus" class="small" role="status" aria-live="polite" style="margin-top:8px"></div>
        <button class="btn primary" id="realExpenseSave" type="submit" style="margin-top:14px">Save itemized expense</button>
      </div>
    </form>
    <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid var(--line);margin-top:22px;padding-top:16px">
      <button class="btn primary" type="button" id="realExpenseTabList" aria-pressed="true">Expenses</button>
      <button class="btn" type="button" id="realExpenseTabBalances" aria-pressed="false">Who owes what</button>
    </div>
    <div id="realExpenseListView" style="margin-top:12px"><h3 style="font-size:20px">Saved expenses</h3><div id="realExpenseList" style="margin-top:10px"></div></div>
    <div id="realExpenseBalanceView" hidden style="margin-top:12px"><h3 style="font-size:20px">Group balances</h3><p class="sub">Each person’s shares are compared with what they paid. Suggested payments bring everyone even.</p><div id="realExpenseBalanceSummary" style="margin-top:12px"></div><div id="realExpenseSettlements" style="margin-top:16px"></div></div>
    <section style="margin-top:22px;padding:16px;border:1px solid var(--line);border-radius:12px;background:var(--bg)">
      <h3 style="font-size:19px;margin:0 0 6px">AI explanation</h3>
      <p class="small">Ask a question about this group’s expenses, balances, or suggested payments. The current split summary, including member names and item details, is sent to Anthropic Claude. Review the saved items and claims before acting on any suggestion.</p>
      <label class="small" for="fairshareAiQuestion">Your question</label>
      <textarea id="fairshareAiQuestion" rows="2" maxlength="600" placeholder="Why does Alex owe more? How could we settle these balances?" style="display:block;width:100%;padding:10px;border:1px solid var(--line);border-radius:10px;margin:6px 0 10px"></textarea>
      <button class="btn primary" id="explainFairshare" type="button">Explain this split</button>
      <div id="fairshareAiAnswer" class="small" role="status" aria-live="polite" style="margin-top:12px;white-space:pre-wrap"></div>
      <p class="small" style="margin:10px 0 0">AI explanations can be wrong. Fairshare’s saved item assignments and cent-based calculations are the source of truth. No payments are made by this feature.</p>
    </section>`;
  // This screen previously contained the prototype trip/event flow.
  // Replace that entire legacy layout so only the real group-expenses UI remains.
  const narrow = screen.querySelector(".narrow");
  if (narrow) narrow.replaceChildren(panel);
  else screen.replaceChildren(panel);
}

const groupSelect = $("realExpenseGroup");
groupSelect?.addEventListener("change", () => {
  loadMembersAndExpenses().catch(error => say("Couldn't switch groups: " + error.message, true));
});
const payerSelect = $("realExpensePayer");
const memberBox = $("realExpenseMembers");
const listBox = $("realExpenseList");
const balanceSummary = $("realExpenseBalanceSummary");
const settlementBox = $("realExpenseSettlements");
const statusBox = $("realExpenseStatus");
const saveButton = $("realExpenseSave");
let groups = [];
let members = [];
let selectedMembers = new Set();
let currentUser = null;
let currentBalanceContext = null;

function say(text, error = false) {
  if (!statusBox) return;
  statusBox.textContent = text;
  statusBox.style.color = error ? "var(--bad)" : "var(--muted)";
}
function money(cents) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format((cents || 0) / 100);
}
function displayName(profile, id) {
  return profile?.display_name || (id === currentUser?.id ? "You" : "Group member");
}
function option(select, value, label) {
  const node = document.createElement("option");
  node.value = value;
  node.textContent = label;
  select.append(node);
}
async function loadGroups() {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) return;
  currentUser = user;
  const { data: memberships, error } = await supabase
    .from("group_members").select("group_id").eq("user_id", user.id);
  if (error) throw error;
  const ids = [...new Set((memberships || []).map(row => row.group_id))];
  const { data: rows, error: groupsError } = ids.length
    ? await supabase.from("groups").select("id,name,kind").in("id", ids).order("created_at", { ascending: false })
    : { data: [], error: null };
  if (groupsError) throw groupsError;
  groups = rows || [];
  groupSelect.replaceChildren();
  if (!groups.length) {
    option(groupSelect, "", "Create or join a group first");
    groupSelect.disabled = true;
    say("Create or join a group on your dashboard before adding expenses.", true);
    listBox.textContent = "";
    return;
  }
  groupSelect.disabled = false;
  groups.forEach(group => option(groupSelect, group.id, group.name));
  await loadMembersAndExpenses();
}
async function loadMembersAndExpenses() {
  currentBalanceContext = null;
  if ($("fairshareAiAnswer")) $("fairshareAiAnswer").textContent = "";
  const groupId = groupSelect.value;
  if (!groupId) return;
  say("Loading group members…");
  const { data: rows, error } = await supabase
    .from("group_members").select("user_id").eq("group_id", groupId);
  if (error) throw error;
  const ids = [...new Set((rows || []).map(row => row.user_id))];
  const { data: profiles, error: profileError } = ids.length
    ? await supabase.from("profiles").select("id,display_name,dietary_preferences").in("id", ids)
    : { data: [], error: null };
  if (profileError) throw new Error("Couldn't read group member names. Check the profiles table's SELECT policy: " + profileError.message);
  const byId = new Map((profiles || []).map(profile => [profile.id, profile]));
  members = ids.map(id => ({ id, name: displayName(byId.get(id), id), preferences: new Set(byId.get(id)?.dietary_preferences || []) }));
  selectedMembers = new Set(ids);
  renderMembers();
  renderPayers();
  renderDietPreferenceControls();
  await loadExpenses();
  say("");
}
function renderMembers() {
  if (!memberBox) return;
  memberBox.replaceChildren();
  members.forEach(member => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = member.name;
    const paint = () => {
      const selected = selectedMembers.has(member.id);
      button.setAttribute("aria-pressed", String(selected));
      button.style.cssText = [
        "display:inline-flex",
        "align-items:center",
        "justify-content:center",
        "min-height:40px",
        "padding:8px 14px",
        "border:2px solid " + (selected ? "#245b3c" : "#8b8175"),
        "border-radius:999px",
        "background:" + (selected ? "#245b3c" : "#fff"),
        "color:" + (selected ? "#fff" : "#29251f"),
        "font:600 15px/1.2 system-ui,sans-serif",
        "cursor:pointer",
        "opacity:1",
        "visibility:visible"
      ].join(";");
    };
    paint();
    button.addEventListener("click", () => {
      if (selectedMembers.has(member.id)) selectedMembers.delete(member.id);
      else selectedMembers.add(member.id);
      paint();
    });
    memberBox.append(button);
  });
}
function renderPayers() {
  payerSelect.replaceChildren();
  members.forEach(member => option(payerSelect, member.id, member.name));
}
async function loadExpenses() {
  currentBalanceContext = null;
  listBox.textContent = "Loading expenses…";
  const { data: expenses, error } = await supabase
    .from("expenses")
    .select("id,title,total_cents,paid_by,status,created_at")
    .eq("group_id", groupSelect.value)
    .order("created_at", { ascending: false });
  if (error) throw error;
  listBox.replaceChildren();
  if (!expenses?.length) {
    const empty = document.createElement("p");
    empty.className = "small";
    empty.textContent = "No saved expenses in this group yet.";
    listBox.append(empty);
    renderBalances([], [], []);
    return;
  }
  const ids = expenses.map(expense => expense.id);
  const { data: items, error: itemError } = await supabase
    .from("expense_items").select("id,expense_id,name,amount_cents").in("expense_id", ids);
  if (itemError) throw itemError;
  const itemIds = (items || []).map(item => item.id);
  const { data: claims, error: claimError } = itemIds.length
    ? await supabase.from("item_claims").select("item_id,user_id,share_weight").in("item_id", itemIds)
    : { data: [], error: null };
  if (claimError) throw claimError;
  const memberNames = new Map(members.map(member => [member.id, member.name]));
  const claimsByItem = new Map();
  (claims || []).forEach(claim => {
    if (!claimsByItem.has(claim.item_id)) claimsByItem.set(claim.item_id, []);
    claimsByItem.get(claim.item_id).push(memberNames.get(claim.user_id) || "Group member");
  });
  const itemsByExpense = new Map();
  (items || []).forEach(item => {
    if (!itemsByExpense.has(item.expense_id)) itemsByExpense.set(item.expense_id, []);
    itemsByExpense.get(item.expense_id).push(item);
  });
  expenses.forEach(expense => {
    const card = document.createElement("article");
    card.style.cssText = "padding:12px 0;border-top:1px solid var(--line)";
    const top = document.createElement("div");
    top.style.cssText = "display:flex;justify-content:space-between;gap:12px;font-weight:600";
    const title = document.createElement("span");
    title.textContent = expense.title;
    const amount = document.createElement("span");
    amount.textContent = money(expense.total_cents);
    top.append(title, amount);
    const meta = document.createElement("p");
    meta.className = "small";
    meta.style.margin = "4px 0";
    const payer = memberNames.get(expense.paid_by) || "Payer not listed";
    const itemNames = (itemsByExpense.get(expense.id) || []).flatMap(item => claimsByItem.get(item.id) || []);
    meta.textContent = "Paid by " + payer + (itemNames.length ? " · Shared by " + [...new Set(itemNames)].join(", ") : "") + " · " + new Date(expense.created_at).toLocaleDateString();
    card.append(top, meta);
    const expenseItems = itemsByExpense.get(expense.id) || [];
    if (expenseItems.length) {
      const details = document.createElement("details");
      details.style.cssText = "margin-top:8px;padding:8px 10px;background:var(--bg);border-radius:10px";
      const summary = document.createElement("summary");
      summary.textContent = "View receipt breakdown (" + expenseItems.length + " lines)";
      summary.style.cssText = "cursor:pointer;font-weight:600;font-size:14px";
      details.append(summary);
      expenseItems.forEach(item => {
        const line = document.createElement("div");
        line.style.cssText = "display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid var(--line);font-size:14px";
        const name = document.createElement("span");
        const peopleOnItem = claimsByItem.get(item.id) || [];
        name.textContent = item.name + (peopleOnItem.length ? " · " + peopleOnItem.join(", ") : " · unclaimed");
        const price = document.createElement("strong");
        price.textContent = money(item.amount_cents);
        line.append(name, price);
        details.append(line);
      });
      card.append(details);
    }
    listBox.append(card);
  });

  renderBalances(expenses, items || [], claims || []);
}

function renderBalances(expenses, items, claims) {
  const net = new Map(members.map(member => [member.id, 0]));
  const names = new Map(members.map(member => [member.id, member.name]));
  const claimsByItem = new Map();
  claims.forEach(claim => {
    if (!claimsByItem.has(claim.item_id)) claimsByItem.set(claim.item_id, []);
    claimsByItem.get(claim.item_id).push(claim);
  });
  const itemsByExpense = new Map();
  items.forEach(item => {
    if (!itemsByExpense.has(item.expense_id)) itemsByExpense.set(item.expense_id, []);
    itemsByExpense.get(item.expense_id).push(item);
  });
  const distribute = (amount, itemClaims) => {
    if (!itemClaims?.length || amount === 0) return;
    const totalWeight = itemClaims.reduce((sum, claim) => sum + Number(claim.share_weight || 1), 0);
    if (!totalWeight) return;
    let allocated = 0;
    itemClaims.forEach((claim, index) => {
      const share = index === itemClaims.length - 1
        ? amount - allocated
        : Math.round(amount * Number(claim.share_weight || 1) / totalWeight);
      allocated += share;
      if (net.has(claim.user_id)) net.set(claim.user_id, net.get(claim.user_id) - share);
    });
  };
  expenses.forEach(expense => {
    if (expense.paid_by && net.has(expense.paid_by)) net.set(expense.paid_by, net.get(expense.paid_by) + Number(expense.total_cents || 0));
    (itemsByExpense.get(expense.id) || []).forEach(item => {
      distribute(Number(item.amount_cents || 0), claimsByItem.get(item.id) || []);
    });
  });
  balanceSummary.replaceChildren();
  const rows = members.map(member => ({ ...member, cents: net.get(member.id) || 0 }));
  if (!expenses.length) {
    const empty = document.createElement("p"); empty.className = "small"; empty.textContent = "Add an expense to see group balances."; balanceSummary.append(empty);
    settlementBox.replaceChildren(); return;
  }
  rows.forEach(row => {
    const line = document.createElement("div");
    line.style.cssText = "display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)";
    const label = document.createElement("span"); label.textContent = row.name;
    const amount = document.createElement("strong"); amount.textContent = (row.cents > 0 ? "gets back " : row.cents < 0 ? "owes " : "settled ") + money(Math.abs(row.cents));
    amount.style.color = row.cents > 0 ? "var(--ok)" : row.cents < 0 ? "var(--warm)" : "var(--muted)";
    line.append(label, amount); balanceSummary.append(line);
  });
  const debtors = rows.filter(row => row.cents < 0).map(row => ({ id: row.id, cents: -row.cents }));
  const creditors = rows.filter(row => row.cents > 0).map(row => ({ id: row.id, cents: row.cents }));
  const transfers = [];
  let d = 0, c = 0;
  while (d < debtors.length && c < creditors.length) {
    const amount = Math.min(debtors[d].cents, creditors[c].cents);
    if (amount > 0) transfers.push({ from: debtors[d].id, to: creditors[c].id, cents: amount });
    debtors[d].cents -= amount; creditors[c].cents -= amount;
    if (!debtors[d].cents) d++;
    if (!creditors[c].cents) c++;
  }
  currentBalanceContext = {
    groupName: groupSelect.selectedOptions[0]?.textContent || "Current group",
    currency: "USD",
    expenses: expenses.map(expense => ({
      title: expense.title,
      total_cents: Number(expense.total_cents || 0),
      paid_by: names.get(expense.paid_by) || "Group member",
      items: (itemsByExpense.get(expense.id) || []).map(item => ({
        name: item.name,
        amount_cents: Number(item.amount_cents || 0),
        shared_by: (claimsByItem.get(item.id) || []).map(claim => names.get(claim.user_id) || "Group member")
      }))
    })),
    balances: rows.map(row => ({person: row.name, net_cents: row.cents})),
    suggestedPayments: transfers.map(transfer => ({
      from: names.get(transfer.from) || "Group member",
      to: names.get(transfer.to) || "Group member",
      amount_cents: transfer.cents
    }))
  };
  settlementBox.replaceChildren();
  const heading = document.createElement("h3"); heading.style.fontSize = "18px"; heading.textContent = "Suggested payments"; settlementBox.append(heading);
  if (!transfers.length) {
    const settled = document.createElement("p"); settled.className = "small"; settled.textContent = "Everyone is even."; settlementBox.append(settled);
  } else {
    transfers.forEach(transfer => {
      const line = document.createElement("div"); line.style.cssText = "padding:9px 0;border-bottom:1px solid var(--line)";
      const text = document.createElement("strong"); text.textContent = (names.get(transfer.from) || "Member") + " pays " + (names.get(transfer.to) || "Member") + " " + money(transfer.cents);
      line.append(text); settlementBox.append(line);
    });
    const note = document.createElement("p"); note.className = "small"; note.style.marginTop = "10px"; note.textContent = "These are suggested transfers only. Payments are not marked as completed in Fairshare yet."; settlementBox.append(note);
  }
}

function showExpenseView(view) {
  const isBalances = view === "balances";
  $("realExpenseListView").hidden = isBalances;
  $("realExpenseBalanceView").hidden = !isBalances;
  $("realExpenseTabList").setAttribute("aria-pressed", String(!isBalances));
  $("realExpenseTabBalances").setAttribute("aria-pressed", String(isBalances));
  $("realExpenseTabList").classList.toggle("primary", !isBalances);
  $("realExpenseTabBalances").classList.toggle("primary", isBalances);
}
$("realExpenseTabList")?.addEventListener("click", () => showExpenseView("list"));
$("realExpenseTabBalances")?.addEventListener("click", () => showExpenseView("balances"));

$("explainFairshare")?.addEventListener("click", async () => {
  const button = $("explainFairshare");
  const answer = $("fairshareAiAnswer");
  const question = $("fairshareAiQuestion")?.value.trim() || "Explain the current group balances and the main reasons behind them.";
  if (!currentUser) { answer.textContent = "Sign in to use the AI explanation."; return; }
  if (!currentBalanceContext?.expenses?.length) { answer.textContent = "Add and save an expense before asking for an explanation."; return; }
  button.disabled = true;
  answer.textContent = "Reviewing the current split…";
  try {
    const { data, error } = await supabase.functions.invoke("fairshare-ai", {
      body: { task: "explain", question, snapshot: currentBalanceContext }
    });
    if (error) throw error;
    if (!data?.answer) throw new Error("The AI response was empty.");
    answer.textContent = data.answer;
  } catch (error) {
    answer.textContent = "AI explanation is not available yet. The secure Fairshare AI function needs to be deployed and configured in Supabase. Details: " + error.message;
  } finally { button.disabled = false; }
});
window.addEventListener("fairshare:open-group", async event => {
  const groupId = event.detail?.groupId;
  if (!groupId || !groupSelect) return;
  try {
    // The dashboard and expense modules load independently. Make sure the
    // expense dropdown has finished loading before selecting the clicked group.
    await loadGroups();
    groupSelect.value = groupId;
    if (groupSelect.value !== groupId) {
      say("That group is not available in your account. Refresh and try again.", true);
      return;
    }
    // Open the real group-expenses screen directly. This avoids relying on the legacy prototype router.
    document.querySelectorAll(".screen").forEach(node => { node.hidden = node.id !== "scr-trip"; });
    $("scr-trip").hidden = false;
    window.scrollTo(0, 0);
    showExpenseView("list");
    await loadMembersAndExpenses();
  } catch (error) {
    say("Could not open this group: " + error.message, true);
  }
});
$("realExpenseGroup")?.addEventListener("change", () => loadMembersAndExpenses().catch(error => say(error.message, true)));

let receiptDraft = [];
let receiptPhotoFile = null;
let receiptExpectedSubtotal = null;
let receiptExpectedTotal = null;
const receiptPhotoInput = $("receiptPhoto");
const receiptTextInput = $("receiptText");
const receiptReview = $("receiptReview");
const receiptItemsBox = $("receiptItems");
const receiptStatus = $("receiptReadStatus");
const centsFromInput = id => Math.round((Number($(id)?.value || 0)) * 100);
const formatDollars = cents => (Number(cents || 0) / 100).toFixed(2);

function parseReceiptLines(raw) {
  const result = { items: [], tax: 0, tip: 0, subtotal: null, total: null };
  const lines = String(raw || "").split(/\r?\n/).map(line =>
    line.replace(/&#x20;/gi, " ").replace(/&nbsp;/gi, " ")
      .replace(/^\s*\|\s*/, "").replace(/\s*\|\s*$/, "")
      .replace(/^\s*\|?\s*:?-{2,}:?\s*\|?\s*$/, "")
      .trim().replace(/[.·•]{2,}/g, " ").replace(/\s+/g, " ")
  ).filter(line => line && !/^[-|\s]+$/.test(line));
  let pendingName = "";
  let pendingQuantity = false;
  let footerStarted = false;
  const footerAmounts = [];
  const parseAmount = value => {
    let normalized = value.replace(/[$\s]/g, "");
    if (/^\d{1,3}(,\d{3})+\.\d{2}$/.test(normalized)) normalized = normalized.replace(/,/g, "");
    else if (/^\d+,\d{2}$/.test(normalized)) normalized = normalized.replace(",", ".");
    else normalized = normalized.replace(/,/g, "");
    const number = Number(normalized);
    return Number.isFinite(number) ? Math.round(number * 100) : null;
  };
  const cleanName = value => String(value || "")
    .replace(/^\d+\s+/, "")
    .replace(/\s+[@฿]\s*[\d,.]+\s*$/i, "")
    .replace(/[.\s]+$/, "").trim();
  const addLine = (name, rawAmount) => {
    const amount = parseAmount(rawAmount);
    name = cleanName(name);
    if (amount == null) return;
    const lower = name.toLowerCase().replace(/[^a-z0-9% ]/g, "").trim();
    if (/^(sub\s?total|subtotal)$/.test(lower)) result.subtotal = amount;
    else if (/\b(tax|hst|gst|vat)\b/.test(lower)) result.tax += amount;
    else if (/\b(tip|gratuity)\b/.test(lower)) result.tip += amount;
    else if (/^(grand\s+)?total$|^amount due$/.test(lower)) result.total = amount;
    else if (/\b(change|cash|visa|mastercard|card|tendered)\b/.test(lower)) return;
    else if (!name || /^\d+(?:\s*%|\s*@.*)?$/.test(lower) || /^\d+[\/\d]+$/.test(lower)) {
      result.items.push({ name: "Unidentified item (check name)", amount_cents: amount, claims: new Set() });
    } else {
      result.items.push({ name, amount_cents: amount, claims: new Set() });
    }
  };
  for (const line of lines) {
    const footerLabel = line.toLowerCase().replace(/[^a-z ]/g, "").trim();
    if (/^(food|food\s+tax|tax|hst|gst|vat|sales\s+tax)$/.test(footerLabel)) {
      footerStarted = true;
      pendingName = "";
      pendingQuantity = false;
      continue;
    }
    if (/^(grand\s+)?total$|^amount due$/.test(footerLabel)) {
      footerStarted = true;
      pendingName = "";
      pendingQuantity = false;
      continue;
    }
    const standalone = line.match(/^\$?\s*(-?\d[\d,]*[.]\d{2})\s*$/);
    if (standalone) {
      if (footerStarted) footerAmounts.push(parseAmount(standalone[1]));
      else if (pendingName) addLine(pendingName, standalone[1]);
      else if (pendingQuantity) addLine("Unidentified item (check name)", standalone[1]);
      pendingName = "";
      pendingQuantity = false;
      continue;
    }
    // Many receipts print "ITEM @ UNIT PRICE" and put the extended line total below it.
    const unitPriceLine = line.match(/^(.*?)\s+[@฿]\s*\$?([\d,]+[.]\d{2})\s*$/i);
    if (unitPriceLine) {
      const name = cleanName(unitPriceLine[1]);
      if (name && !/^\d+$/.test(name)) {
        pendingName = name;
        pendingQuantity = false;
      } else {
        pendingQuantity = true;
      }
      continue;
    }
    const sameLine = line.match(/^(.*?)\s+\$?(-?\d[\d,]*[.]\d{2})\s*$/);
    if (sameLine) {
      const label = sameLine[1].trim();
      const quantityOnly = /^\d+(?:\s*@)?$/.test(label);
      if (quantityOnly) { pendingQuantity = true; pendingName = ""; }
      else { addLine(label, sameLine[2]); pendingName = ""; pendingQuantity = false; }
      continue;
    }
    if (/^\d+(?:\s+@\s*\$?[\d,.]+)?$/.test(line) || /^\d+\s*%$/.test(line)) {
      pendingQuantity = true;
      continue;
    }
    if (/^\d+[\/\d]+$/.test(line)) continue;
    if (/^\$?\s*[\d,.]+$/.test(line)) continue;
    if (pendingName) pendingName += " " + line;
    else pendingName = line;
  }
  // Some receipts print footer labels first, followed by a column of amounts.
  // Match those amounts to the item subtotal and the arithmetic total.
  if (footerAmounts.length) {
    const itemSum = result.items.reduce((sum, item) => sum + item.amount_cents, 0);
    const amounts = footerAmounts.filter(Number.isFinite);
    const subtotalMatch = amounts.find(amount => amount === itemSum);
    if (subtotalMatch != null) result.subtotal = subtotalMatch;
    const totalMatch = amounts.find(amount =>
      amount > itemSum && amounts.some(other => other > 0 && itemSum + other === amount)
    );
    if (totalMatch != null) {
      result.total = totalMatch;
      if (!result.tax) result.tax = totalMatch - itemSum;
    } else if (subtotalMatch != null && !result.tax) {
      const taxMatch = amounts.find(amount => amount > 0 && amount !== subtotalMatch && itemSum + amount > itemSum);
      if (taxMatch != null) result.tax = taxMatch;
    }
  }
  return result;
}
function receiptPeopleWeights() {
  const weights = new Map(members.map(m => [m.id, 0]));
  receiptDraft.forEach(item => {
    const ids = [...item.claims].filter(id => weights.has(id));
    if (!ids.length || item.amount_cents <= 0) return;
    const each = item.amount_cents / ids.length;
    ids.forEach(id => weights.set(id, weights.get(id) + each));
  });
  return weights;
}
const DIETARY_OPTIONS = [
  {id:"vegetarian",label:"Vegetarian"},
  {id:"vegan",label:"Vegan"},
  {id:"halal",label:"Halal"},
  {id:"dairy_free",label:"Dairy-free"},
  {id:"gluten_free",label:"Gluten-free"},
  {id:"nut_free",label:"Nut-free"},
  {id:"no_pork",label:"No pork"},
  {id:"no_alcohol",label:"No alcohol"}
];
function preferenceConflict(itemName, preferences) {
  const name = String(itemName || "").toLowerCase();
  const rules = {
    meat: /\b(chicken|beef|steak|pork|bacon|ham|sausage|burger|turkey|lamb|brisket|pepperoni|meatball|ribs?|wings?|salami|prosciutto|hot dog|bratwurst|veal|duck|chorizo|carnitas|pulled pork)\b/i,
    seafood: /\b(shrimp|prawn|crab|lobster|fish|salmon|tuna|cod|anchov|sardine|clam|mussel|oyster|scallop|seafood)\b/i,
    dairy: /\b(milk|cheese|butter|cream|yogurt|yoghurt|whey|casein|ice cream)\b/i,
    egg: /\b(egg|eggs|omelet|omelette|mayo|mayonnaise)\b/i,
    gluten: /\b(wheat|bread|pasta|noodle|flour|crouton|tortilla|barley|rye)\b/i,
    nuts: /\b(almond|cashew|walnut|pecan|pistachio|peanut|hazelnut|nut butter)\b/i,
    alcohol: /\b(beer|wine|vodka|rum|whiskey|whisky|tequila|gin|brandy|liqueur|cocktail)\b/i,
    pork: /\b(pork|bacon|ham|prosciutto|pepperoni|sausage|chorizo|lard)\b/i
  };
  const conflicts = [];
  if (preferences.has("vegetarian") && (rules.meat.test(name) || rules.seafood.test(name))) conflicts.push("vegetarian");
  if (preferences.has("vegan") && (rules.meat.test(name) || rules.seafood.test(name) || rules.dairy.test(name) || rules.egg.test(name))) conflicts.push("vegan");
  if (preferences.has("dairy_free") && rules.dairy.test(name)) conflicts.push("dairy-free");
  if (preferences.has("gluten_free") && rules.gluten.test(name)) conflicts.push("gluten-free");
  if (preferences.has("nut_free") && rules.nuts.test(name)) conflicts.push("nut-free");
  if (preferences.has("no_pork") && rules.pork.test(name)) conflicts.push("no pork");
  if ((preferences.has("no_alcohol") || preferences.has("halal")) && rules.alcohol.test(name)) conflicts.push("no alcohol");
  if (preferences.has("halal") && rules.pork.test(name)) conflicts.push("halal");
  return [...new Set(conflicts)];
}
function renderDietPreferenceControls() {
  const box = $("dietPreferenceOptions");
  const status = $("dietPreferenceStatus");
  if (!box || !currentUser) return;
  box.replaceChildren();
  const me = members.find(member => member.id === currentUser.id);
  const selected = me?.preferences || new Set();
  DIETARY_OPTIONS.forEach(pref => {
    const label = document.createElement("label");
    label.style.cssText = "display:inline-flex;align-items:center;gap:6px;padding:7px 10px;border:1px solid var(--line);border-radius:999px;background:var(--surface);font-size:14px";
    const input = document.createElement("input");
    input.type = "checkbox"; input.checked = selected.has(pref.id);
    input.addEventListener("change", async () => {
      const next = new Set(me?.preferences || []);
      if (input.checked) next.add(pref.id); else next.delete(pref.id);
      input.disabled = true;
      if (status) status.textContent = "Saving your preferences…";
      try {
        const { error } = await supabase.from("profiles").update({dietary_preferences:[...next]}).eq("id", currentUser.id);
        if (error) throw error;
        if (me) me.preferences = next;
        if (input.checked) receiptDraft.forEach(item => { if (preferenceConflict(item.name, next).length) item.claims.delete(currentUser.id); });
        if (status) status.textContent = next.size ? "Saved. Matching items will be suggested as excluded for you." : "Saved. No dietary preferences are active.";
        if (receiptDraft.length) renderReceiptDraft();
      } catch (error) {
        input.checked = !input.checked;
        if (status) status.textContent = "Couldn't save preferences: " + error.message;
      } finally { input.disabled = false; }
    });
    label.append(input, document.createTextNode(pref.label));
    box.append(label);
  });
  if (status && !status.textContent) status.textContent = selected.size ? "Your preferences are saved to your profile." : "No preferences saved yet.";
}
function renderReceiptDraft() {
  receiptItemsBox.replaceChildren();
  receiptDraft.forEach((item, index) => {
    const row = document.createElement("div");
    row.style.cssText = "padding:12px 0;border-top:1px solid var(--line)";
    const fields = document.createElement("div");
    fields.style.cssText = "display:grid;grid-template-columns:minmax(0,1fr) 110px auto;gap:8px;align-items:center";
    const name = document.createElement("input");
    name.type = "text"; name.value = item.name; name.maxLength = 100; name.setAttribute("aria-label","Item name");
    name.style.cssText = "min-width:0;width:100%;padding:8px;border:1px solid var(--line);border-radius:8px";
    name.addEventListener("input", () => item.name = name.value);
    name.addEventListener("change", () => {
      item.name = name.value;
      members.forEach(member => { if (preferenceConflict(item.name, member.preferences || new Set()).length) item.claims.delete(member.id); });
      renderReceiptDraft();
    });
    const price = document.createElement("input");
    price.type = "number"; price.min = "-99999"; price.step = "0.01"; price.value = formatDollars(item.amount_cents); price.setAttribute("aria-label","Item price");
    price.style.cssText = "min-width:0;width:100%;padding:8px;border:1px solid var(--line);border-radius:8px";
    price.addEventListener("change", () => { item.amount_cents = Math.round(Number(price.value || 0) * 100); updateReceiptTotal(); });
    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "btn"; remove.textContent = "Remove";
    remove.addEventListener("click", () => { receiptDraft.splice(index,1); renderReceiptDraft(); });
    fields.append(name,price,remove);
    const chips = document.createElement("div");
    chips.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:9px";
    members.forEach(member => {
      const chip = document.createElement("button");
      chip.type = "button";
      const conflicts = preferenceConflict(item.name, member.preferences || new Set());
      chip.textContent = member.name + (conflicts.length ? " · " + conflicts.join(", ") : "");
      chip.title = conflicts.length ? "Preference match: " + conflicts.join(", ") + ". Tap to override if this person should share it." : "Tap to change who shares this item.";
      const paint = () => {
        const on = item.claims.has(member.id);
        chip.setAttribute("aria-pressed",String(on));
        chip.style.cssText = "padding:7px 12px;border-radius:999px;border:2px solid "+(on?"#245b3c":conflicts.length?"#b7791f":"#8b8175")+";background:"+(on?"#245b3c":"#fff")+";color:"+(on?"#fff":conflicts.length?"#80520b":"#29251f")+";font:600 14px system-ui;cursor:pointer";
      };
      paint();
      chip.addEventListener("click",() => { if(item.claims.has(member.id)) item.claims.delete(member.id); else item.claims.add(member.id); paint(); updateReceiptTotal(); });
      chips.append(chip);
    });
    row.append(fields,chips);
    receiptItemsBox.append(row);
  });
  updateReceiptTotal();
}
function updateReceiptTotal() {
  const subtotal = receiptDraft.reduce((sum,item) => sum + Number(item.amount_cents || 0),0);
  const total = subtotal + centsFromInput("receiptTax") + centsFromInput("receiptTip");
  $("receiptTotal").textContent = "Receipt total: " + money(total);
  if (receiptExpectedSubtotal != null) {
    const matches = subtotal === receiptExpectedSubtotal;
    receiptStatus.textContent = matches
      ? "Item prices now match the printed subtotal. Review the names and claims before saving."
      : "Not ready to save: item prices add up to " + money(subtotal) + ", but the printed subtotal is " + money(receiptExpectedSubtotal) + ". Correct or remove misread lines until they match.";
    receiptStatus.style.color = matches ? "var(--ok)" : "var(--bad)";
  }
}
function applyParsedReceipt(parsed) {
  receiptExpectedSubtotal = parsed.subtotal;
  receiptExpectedTotal = parsed.total;
  receiptDraft = parsed.items.map(item => ({
    ...item,
    claims: new Set(members.filter(member => !preferenceConflict(item.name, member.preferences || new Set()).length).map(member => member.id))
  }));
  $("receiptTax").value = formatDollars(parsed.tax);
  $("receiptTip").value = formatDollars(parsed.tip);
  $("receiptTitle").value = groupSelect.selectedOptions[0]?.textContent ? "Receipt · " + groupSelect.selectedOptions[0].textContent : "Receipt";
  receiptReview.hidden = false;
  renderReceiptDraft();
  const parsedSum = parsed.items.reduce((sum,item) => sum + item.amount_cents,0);
  if (parsed.subtotal != null && parsed.subtotal !== parsedSum) {
    receiptStatus.textContent = "Not ready to save: extracted items add up to " + money(parsedSum) + ", but the printed subtotal is " + money(parsed.subtotal) + ". Correct or remove misread lines until they match.";
    receiptStatus.style.color = "var(--bad)";
  } else if (parsed.total != null && parsed.total !== parsedSum + parsed.tax + parsed.tip) {
    receiptStatus.textContent = "Check the receipt totals: the extracted items, tax, and tip do not add up to the printed total of " + money(parsed.total) + ". Correct the amounts before saving.";
    receiptStatus.style.color = "var(--bad)";
  } else {
    receiptStatus.textContent = "Receipt read. Review every item and who shared it before saving.";
    receiptStatus.style.color = "var(--muted)";
  }
}
receiptPhotoInput?.addEventListener("change",event => {
  receiptPhotoFile = event.target.files?.[0] || null;
  if (receiptPhotoFile) receiptStatus.textContent = "Photo selected. Choose Read photo to extract its items.";
});
$("readReceiptPhoto")?.addEventListener("click",async () => {
  if (!receiptPhotoFile) { receiptStatus.textContent = "Choose a receipt photo first."; return; }
  const button = $("readReceiptPhoto");
  button.disabled = true; receiptStatus.textContent = "Reading the receipt photo. The first scan may take a little longer…";
  try {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("The receipt photo could not be opened."));
      reader.readAsDataURL(receiptPhotoFile);
    });
    const imageBase64 = dataUrl.split(",")[1] || "";
    const { data, error } = await supabase.functions.invoke("fairshare-ai", {
      body: { task: "extract_receipt", imageBase64, mediaType: receiptPhotoFile.type }
    });
    if (error) throw error;
    if (!data?.text) throw new Error("The AI could not read the receipt.");
    receiptTextInput.value = data.text;
    const parsed = parseReceiptLines(data.text);
    if (!parsed.items.length) throw new Error("The AI response did not contain readable item prices.");
    applyParsedReceipt(parsed);
    receiptStatus.textContent = "AI extracted a draft. Check every item, amount, tax, tip, and assignment before saving.";
  } catch (aiError) {
    receiptStatus.textContent = "AI receipt reading isn't configured or couldn't read this photo. Trying local text recognition instead…";
    try {
      const { createWorker } = await import("https://esm.sh/tesseract.js@6.0.1");
      const worker = await createWorker("eng");
      try {
        const result = await worker.recognize(receiptPhotoFile);
        receiptTextInput.value = result.data.text || "";
        const parsed = parseReceiptLines(result.data.text || "");
        if (!parsed.items.length) throw new Error("I couldn't find item prices. Try a clearer photo or paste the receipt text.");
        applyParsedReceipt(parsed);
        receiptStatus.textContent = "Local text recognition created a draft. Review all details before saving.";
      } finally { await worker.terminate(); }
    } catch (ocrError) {
      receiptStatus.textContent = "Couldn't read the photo: " + ocrError.message + " You can paste the receipt text instead.";
    }
  } finally { button.disabled = false; }
});
$("parseReceiptText")?.addEventListener("click",() => {
  const parsed = parseReceiptLines(receiptTextInput.value);
  if (!parsed.items.length) { receiptStatus.textContent = "No priced items found. Put each item and its price on a separate line."; return; }
  applyParsedReceipt(parsed);
});
$("addReceiptItem")?.addEventListener("click",() => {
  receiptDraft.push({name:"New item",amount_cents:0,claims:new Set()});
  renderReceiptDraft();
});
["receiptTax","receiptTip"].forEach(id => $(id)?.addEventListener("input",updateReceiptTotal));

$("realExpenseForm")?.addEventListener("submit",async event => {
  event.preventDefault();
  if (!currentUser || !groupSelect.value) return;
  const title = $("receiptTitle").value.trim();
  const payerId = payerSelect.value;
  const taxCents = centsFromInput("receiptTax");
  const tipCents = centsFromInput("receiptTip");
  const subtotalCents = receiptDraft.reduce((sum,item) => sum + Number(item.amount_cents || 0),0);
  const totalCents = subtotalCents + taxCents + tipCents;
  if (!title || !receiptDraft.length || totalCents <= 0) return say("Read a receipt and check its items before saving.",true);
  if (receiptExpectedSubtotal != null && subtotalCents !== receiptExpectedSubtotal) {
    return say("This receipt is not ready to save. Item prices must match the printed subtotal of " + money(receiptExpectedSubtotal) + ". Correct or remove misread lines first.",true);
  }
  if (receiptExpectedTotal != null && totalCents !== receiptExpectedTotal) {
    return say("This receipt is not ready to save. Items, tax, and tip add up to " + money(totalCents) + ", but the printed total is " + money(receiptExpectedTotal) + ". Correct the amounts first.",true);
  }
  if (receiptDraft.some(item => !item.name.trim() || !Number.isFinite(item.amount_cents))) return say("Every item needs a name and a valid price.",true);
  if (receiptDraft.some(item => item.amount_cents > 0 && item.claims.size === 0)) return say("Assign every item to at least one person.",true);
  if (!payerId) return say("Choose who paid.",true);
  const weights = receiptPeopleWeights();
  const weightedPeople = members.filter(member => (weights.get(member.id) || 0) > 0);
  if ((taxCents > 0 || tipCents > 0) && !weightedPeople.length) return say("Claim at least one item before splitting tax and tip.",true);
  saveButton.disabled = true; say("Saving itemized receipt…");
  let expenseId = null;
  try {
    const { data: expense, error } = await supabase.from("expenses").insert({
      group_id: groupSelect.value, created_by: currentUser.id, paid_by: payerId,
      title, subtotal_cents: subtotalCents, total_cents: totalCents
    }).select("id").single();
    if (error) throw error;
    expenseId = expense.id;
    const rows = receiptDraft.map((item,index) => ({
      expense_id: expenseId, name: item.name.trim(), amount_cents: item.amount_cents,
      quantity: 1, sort_order: index, tags: [], is_unclassified: false
    }));
    if (taxCents > 0) rows.push({expense_id:expenseId,name:"Tax",amount_cents:taxCents,quantity:1,sort_order:rows.length,tags:[],is_unclassified:false});
    if (tipCents > 0) rows.push({expense_id:expenseId,name:"Tip",amount_cents:tipCents,quantity:1,sort_order:rows.length,tags:[],is_unclassified:false});
    const { data: savedItems, error: itemError } = await supabase.from("expense_items").insert(rows).select("id,name,sort_order").order("sort_order", { ascending: true });
    if (itemError) throw itemError;
    const itemByNameIndex = [...(savedItems || [])].sort((a,b) => Number(a.sort_order) - Number(b.sort_order));
    const claimsToInsert = [];
    receiptDraft.forEach((item,index) => {
      const saved = itemByNameIndex[index];
      [...item.claims].forEach(userId => claimsToInsert.push({item_id:saved.id,user_id:userId,share_weight:1}));
    });
    let cursor = receiptDraft.length;
    for (const fee of [{name:"Tax",amount:taxCents},{name:"Tip",amount:tipCents}]) {
      if (fee.amount <= 0) continue;
      const saved = itemByNameIndex[cursor++];
      weightedPeople.forEach(member => claimsToInsert.push({
        item_id:saved.id,user_id:member.id,share_weight:Math.max(1,Math.round(weights.get(member.id)))
      }));
    }
    if (claimsToInsert.length) {
      const { error: claimError } = await supabase.from("item_claims").insert(claimsToInsert);
      if (claimError) throw claimError;
    }
    receiptDraft = []; receiptExpectedSubtotal = null; receiptExpectedTotal = null; receiptTextInput.value = ""; receiptPhotoInput.value = ""; receiptPhotoFile = null;
    receiptReview.hidden = true; receiptStatus.textContent = "";
    await loadExpenses();
    say("Itemized receipt saved.");
  } catch (error) {
    if (expenseId) await supabase.from("expenses").delete().eq("id",expenseId);
    say("Couldn't save the receipt: " + error.message,true);
  } finally { saveButton.disabled = false; }
});

supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user) loadGroups().catch(error => say("Couldn't load expenses: " + error.message, true));
  else {
    groups = [];
    members = [];
    groupSelect?.replaceChildren();
    listBox?.replaceChildren();
  }
});
const { data: { session } } = await supabase.auth.getSession();
if (session?.user) {
  try { await loadGroups(); }
  catch (error) { say("Couldn't load expenses: " + error.message, true); }
}
