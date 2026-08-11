const STORAGE_KEY = "promptLabEntries";

const els = {
  weakPrompt: document.getElementById("weak-prompt"),
  role: document.getElementById("role"),
  context: document.getElementById("context"),
  constraints: document.getElementById("constraints"),
  examples: document.getElementById("examples"),
  outputFormat: document.getElementById("output-format"),
  generateBtn: document.getElementById("generate-btn"),
  improvedWrap: document.getElementById("improved-wrap"),
  improvedPrompt: document.getElementById("improved-prompt"),
  copyImproved: document.getElementById("copy-improved"),
  prefillBtn: document.getElementById("prefill-btn"),
  notes: document.getElementById("notes"),
  saveEntryBtn: document.getElementById("save-entry-btn"),
  exportBtn: document.getElementById("export-btn"),
  clearFormBtn: document.getElementById("clear-form-btn"),
  entriesList: document.getElementById("entries-list"),
  runAllBtn: document.getElementById("run-all-btn"),
  runStatus: document.getElementById("run-status"),
};

function getExampleLines() {
  return els.examples.value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function buildPrompt(exampleMode) {
  // exampleMode: "none" | "one" | "all"
  const parts = [];

  if (els.role.value.trim()) {
    parts.push(els.role.value.trim());
  }

  if (els.context.value.trim()) {
    parts.push(`Context: ${els.context.value.trim()}`);
  }

  const task = els.weakPrompt.value.trim();
  if (task) {
    parts.push(`Task: ${task}`);
  }

  if (els.constraints.value.trim()) {
    const constraintLines = els.constraints.value
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => `- ${l}`)
      .join("\n");
    parts.push(`Constraints:\n${constraintLines}`);
  }

  const allExamples = getExampleLines();
  if (allExamples.length && exampleMode !== "none") {
    const chosen = exampleMode === "one" ? allExamples.slice(0, 1) : allExamples;
    parts.push(`Examples:\n${chosen.join("\n")}`);
  }

  if (els.outputFormat.value.trim()) {
    parts.push(`Output format: ${els.outputFormat.value.trim()}`);
  }

  return parts.join("\n\n");
}

function generateImprovedPrompt() {
  const improved = buildPrompt("all");
  els.improvedPrompt.value = improved;
  els.improvedWrap.classList.remove("hidden");
}

function prefillShotPrompts() {
  document.querySelector('.shot-prompt[data-shot="zero"]').value = buildPrompt("none");
  document.querySelector('.shot-prompt[data-shot="one"]').value = buildPrompt("one");
  document.querySelector('.shot-prompt[data-shot="few"]').value = buildPrompt("all");
}

// ---- Backend calls (Claude API, proxied through server.js) ----

function setRunStatus(message, isError) {
  els.runStatus.textContent = message || "";
  els.runStatus.classList.toggle("error", Boolean(isError));
}

async function callClaude(prompt) {
  const response = await fetch("/api/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data.output;
}

async function runShot(shot) {
  const promptEl = document.querySelector(`.shot-prompt[data-shot="${shot}"]`);
  const outputEl = document.querySelector(`.shot-output[data-shot="${shot}"]`);
  const btn = document.querySelector(`.run-btn[data-shot="${shot}"]`);
  const prompt = promptEl.value.trim();

  if (!prompt) {
    setRunStatus("Add a prompt for this column first (or click Pre-fill).", true);
    return;
  }

  btn.disabled = true;
  btn.textContent = "Generating…";
  setRunStatus("");

  try {
    outputEl.value = await callClaude(prompt);
  } catch (err) {
    setRunStatus(`${shot}-shot: ${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Generate with Claude";
  }
}

async function runAllShots() {
  els.runAllBtn.disabled = true;
  setRunStatus("Generating zero-shot, one-shot, and few-shot responses…");
  try {
    await Promise.all(["zero", "one", "few"].map(runShot));
    setRunStatus("Done. Compare the outputs below.");
  } finally {
    els.runAllBtn.disabled = false;
  }
}

function copyImprovedPrompt() {
  if (!els.improvedPrompt.value) return;
  navigator.clipboard.writeText(els.improvedPrompt.value).then(() => {
    const original = els.copyImproved.textContent;
    els.copyImproved.textContent = "Copied!";
    setTimeout(() => (els.copyImproved.textContent = original), 1200);
  });
}

// ---- Portfolio storage ----

function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveEntries(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function collectCurrentEntry() {
  return {
    id: Date.now(),
    createdAt: new Date().toISOString(),
    weakPrompt: els.weakPrompt.value.trim(),
    role: els.role.value.trim(),
    context: els.context.value.trim(),
    constraints: els.constraints.value.trim(),
    examples: els.examples.value.trim(),
    outputFormat: els.outputFormat.value.trim(),
    improvedPrompt: els.improvedPrompt.value.trim() || buildPrompt("all"),
    notes: els.notes.value.trim(),
    shots: {
      zero: {
        prompt: document.querySelector('.shot-prompt[data-shot="zero"]').value.trim(),
        output: document.querySelector('.shot-output[data-shot="zero"]').value.trim(),
      },
      one: {
        prompt: document.querySelector('.shot-prompt[data-shot="one"]').value.trim(),
        output: document.querySelector('.shot-output[data-shot="one"]').value.trim(),
      },
      few: {
        prompt: document.querySelector('.shot-prompt[data-shot="few"]').value.trim(),
        output: document.querySelector('.shot-output[data-shot="few"]').value.trim(),
      },
    },
  };
}

function saveCurrentEntry() {
  const entry = collectCurrentEntry();
  if (!entry.weakPrompt) {
    alert("Add a weak prompt before saving to the portfolio.");
    return;
  }
  const entries = loadEntries();
  entries.unshift(entry);
  saveEntries(entries);
  renderEntries();
}

function deleteEntry(id) {
  const entries = loadEntries().filter((e) => e.id !== id);
  saveEntries(entries);
  renderEntries();
}

function escapeHtml(str) {
  return (str || "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function renderEntries() {
  const entries = loadEntries();
  els.entriesList.innerHTML = "";

  if (!entries.length) {
    els.entriesList.innerHTML = `<p class="empty-state">No saved entries yet. Fill out steps 1 and 2, then save an entry.</p>`;
    return;
  }

  entries.forEach((entry) => {
    const wrap = document.createElement("div");
    wrap.className = "entry";

    const dateLabel = new Date(entry.createdAt).toLocaleString();

    wrap.innerHTML = `
      <div class="entry-header">
        <span class="entry-title">${escapeHtml(entry.weakPrompt)}</span>
        <span class="entry-date">${dateLabel}</span>
      </div>
      <div class="entry-body">
        <h4>Before</h4>
        <pre>${escapeHtml(entry.weakPrompt)}</pre>
        <h4>After</h4>
        <pre>${escapeHtml(entry.improvedPrompt)}</pre>
        ${entry.notes ? `<h4>Notes</h4><pre>${escapeHtml(entry.notes)}</pre>` : ""}
        <h4>Shot comparison</h4>
        <div class="entry-shots">
          ${["zero", "one", "few"].map((shot) => `
            <div>
              <strong>${shot === "zero" ? "Zero" : shot === "one" ? "One" : "Few"}-shot</strong>
              <pre>${escapeHtml(entry.shots[shot].output) || "(no output recorded)"}</pre>
            </div>
          `).join("")}
        </div>
        <button type="button" class="entry-delete" data-id="${entry.id}">Delete entry</button>
      </div>
    `;

    const header = wrap.querySelector(".entry-header");
    const body = wrap.querySelector(".entry-body");
    header.addEventListener("click", () => body.classList.toggle("open"));

    wrap.querySelector(".entry-delete").addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm("Delete this portfolio entry?")) deleteEntry(entry.id);
    });

    els.entriesList.appendChild(wrap);
  });
}

// ---- Export ----

function exportPortfolioMarkdown() {
  const entries = loadEntries();
  if (!entries.length) {
    alert("No entries to export yet.");
    return;
  }

  let md = `# Prompt Improvement Lab — Portfolio\n\n`;
  md += `Generated ${new Date().toLocaleString()}\n\n---\n\n`;

  entries.forEach((entry, i) => {
    md += `## Entry ${entries.length - i}: ${entry.weakPrompt.slice(0, 60)}\n\n`;
    md += `**Saved:** ${new Date(entry.createdAt).toLocaleString()}\n\n`;
    md += `### Before\n\n\`\`\`\n${entry.weakPrompt}\n\`\`\`\n\n`;
    md += `### After\n\n\`\`\`\n${entry.improvedPrompt}\n\`\`\`\n\n`;
    md += `**Role:** ${entry.role || "—"}\n\n`;
    md += `**Context:** ${entry.context || "—"}\n\n`;
    md += `**Constraints:** ${entry.constraints || "—"}\n\n`;
    md += `**Output format:** ${entry.outputFormat || "—"}\n\n`;

    ["zero", "one", "few"].forEach((shot) => {
      const label = shot === "zero" ? "Zero-shot" : shot === "one" ? "One-shot" : "Few-shot";
      const s = entry.shots[shot];
      md += `### ${label}\n\n`;
      md += `**Prompt used:**\n\n\`\`\`\n${s.prompt || "—"}\n\`\`\`\n\n`;
      md += `**Output:**\n\n\`\`\`\n${s.output || "(no output recorded)"}\n\`\`\`\n\n`;
    });

    if (entry.notes) {
      md += `### Notes\n\n${entry.notes}\n\n`;
    }

    md += `---\n\n`;
  });

  const blob = new Blob([md], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "prompt-improvement-portfolio.md";
  a.click();
  URL.revokeObjectURL(url);
}

function clearForm() {
  if (!confirm("Clear all fields in steps 1 and 2? Saved portfolio entries are not affected.")) return;
  [els.weakPrompt, els.role, els.context, els.constraints, els.examples, els.outputFormat, els.notes]
    .forEach((el) => (el.value = ""));
  document.querySelectorAll(".shot-prompt, .shot-output").forEach((el) => (el.value = ""));
  els.improvedPrompt.value = "";
  els.improvedWrap.classList.add("hidden");
}

// ---- Wire up ----

els.generateBtn.addEventListener("click", generateImprovedPrompt);
els.copyImproved.addEventListener("click", copyImprovedPrompt);
els.prefillBtn.addEventListener("click", prefillShotPrompts);
els.saveEntryBtn.addEventListener("click", saveCurrentEntry);
els.exportBtn.addEventListener("click", exportPortfolioMarkdown);
els.clearFormBtn.addEventListener("click", clearForm);
els.runAllBtn.addEventListener("click", runAllShots);
document.querySelectorAll(".run-btn").forEach((btn) => {
  btn.addEventListener("click", () => runShot(btn.dataset.shot));
});

renderEntries();
