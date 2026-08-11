require("dotenv").config();

const express = require("express");
const Anthropic = require("@anthropic-ai/sdk");

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5";

if (!process.env.ANTHROPIC_API_KEY) {
  console.error(
    "Missing ANTHROPIC_API_KEY. Copy .env.example to .env and add your key."
  );
  process.exit(1);
}

const anthropic = new Anthropic();

app.use(express.json());
app.use(express.static(__dirname));

app.post("/api/complete", async (req, res) => {
  const prompt = (req.body && req.body.prompt || "").trim();
  if (!prompt) {
    return res.status(400).json({ error: "Missing 'prompt' in request body." });
  }

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1024,
      output_config: { effort: "low" },
      messages: [{ role: "user", content: prompt }],
    });

    if (response.stop_reason === "refusal") {
      return res.status(422).json({ error: "The model declined to respond to this prompt." });
    }

    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n");

    res.json({ output: text });
  } catch (err) {
    console.error(err);
    const message = err.error?.error?.message || err.message || "Request to Claude failed.";
    res.status(err.status || 500).json({ error: message });
  }
});

app.listen(PORT, () => {
  console.log(`Prompt Improvement Lab running at http://localhost:${PORT}`);
});
