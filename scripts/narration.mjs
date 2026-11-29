// Generates the demo voiceover with Gemini text-to-speech:
//   node --env-file=.env.local scripts/narration.mjs <outDir>
// Writes one WAV per line plus durations.json, used by demo-video.mjs to pace the recording.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const LINES = [
  ["intro", "This is Saans, a smog season air coach. It turns live air quality into a plan your family can actually follow."],
  ["city", "Pick a city. Saans pulls live air data from the Copernicus forecast and estimates India's official air quality index. In Delhi today, the air is very poor."],
  ["forecast", "Smog changes hour by hour. These are the next twenty-four hours, with the cleanest window outlined and the worst hours flagged."],
  ["household", "Next, tell Saans who lives at home, how you get around, and how you cook and heat."],
  ["plan", "Google Gemini writes a short brief for this family, and picks the three actions that matter most, with a reason for each."],
  ["actions", "Every action explains what to do, why it works, and what it changes. Even the air purifier is sized to your bedroom."],
  ["commute", "Low emission choices come with real numbers: the kilograms of carbon dioxide each swap saves, from India-specific emission factors."],
  ["ask", "You can ask questions too. Gemini answers only from today's data, and any sentence with a number the engine didn't calculate is removed."],
  ["hindi", "It speaks Hindi as well, with the same number check."],
  ["safety", "And safety always comes first. Heating with a coal angithi in a closed room puts a carbon monoxide warning right at the top."],
  ["outro", "Saans. The smog is the same for everyone. When and how you breathe it is not."],
];

const MODELS = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts"];
const VOICE = process.env.SAANS_VOICE || "Aoede";
const RATE = 24000;

function wav(pcm) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

async function speak(text) {
  for (let attempt = 0; attempt < 6; attempt++) {
    for (const model of MODELS) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        signal: AbortSignal.timeout(90_000),
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }], // plain text: these models read any style prefix aloud
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
          },
        }),
      });
      if (res.ok) {
        const j = await res.json();
        const data = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData?.data;
        if (data) return { pcm: Buffer.from(data, "base64"), model };
      }
      console.log(`  ${model}: ${res.status}`);
    }
    await new Promise((r) => setTimeout(r, 15_000));
  }
  throw new Error("Text-to-speech failed for: " + text);
}

const out = process.argv[2] ?? "narration";
await mkdir(out, { recursive: true });
const durations = {};
for (const [id, text] of LINES) {
  const { pcm, model } = await speak(text);
  await writeFile(path.join(out, `${id}.wav`), wav(pcm));
  durations[id] = Math.round((pcm.length / 2 / RATE) * 1000);
  console.log(`${id}: ${durations[id]} ms (${model}, ${VOICE})`);
}
await writeFile(path.join(out, "durations.json"), JSON.stringify(durations, null, 2));
