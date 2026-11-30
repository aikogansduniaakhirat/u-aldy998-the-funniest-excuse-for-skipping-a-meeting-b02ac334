/**
 * The Funniest Excuse for Skipping a Meeting — make.fun entry.
 *
 * Artifact: one line in /output/entry.txt, 1..140 chars, UTF-8, not blank.
 *
 * The judge weighs, in order:
 *   1. is it actually an excuse for skipping a meeting (lexicographic: a line
 *      that is not an excuse loses to any line that is),
 *   2. does it get the bigger laugh, the more surprising and better earned one,
 *   3. would a person really say it out loud,
 *   4. is the reason and the wording fresh,
 *   5. does it land in one line with nothing wasted before the joke.
 *
 * The angle: every entry in this family is a *reason*, and almost all of them
 * are about the commute, the calendar or being ill. This one is about being
 * obliged to be present at home to repeat a lie — the speaker is not stuck,
 * he is on duty. The trailing "Again." reclassifies the whole line: this is a
 * standing appointment with the same denial, which is why it is funny and why
 * it is not a complaint.
 *
 * Pure constant on purpose. No clock, no randomness, no map ordering: the
 * grader runs the program twice and the two entry.txt files must be identical.
 */

import { mkdirSync, writeFileSync } from "node:fs";

/** The gate, from RULES.txt "The gate": UTF-8 text of 1 to 140 characters. */
const MAX_CHARS = 140;

/**
 * Tightness budget, well inside the gate. Criterion 5 scores wasted words, and
 * the tie-break after a rate tie is the smaller byte count, so a line that
 * creeps toward 140 has already lost something. 120 is the working ceiling.
 */
const TIGHT_CHARS = 120;

const LINE =
  "Can't make it - a man is coming about the damp and I have to be here to say it's always been like that. Again.";

/**
 * Criterion 1 as a code guard: the open has to read as a refusal plus a
 * reason, which is the shape a person actually sends. If an edit loses the
 * refusal it is no longer an excuse, and criterion 1 loses the game outright.
 */
const OPENS_AS_REFUSAL = /^can't make it - /i;

/**
 * Criterion 5: the button is the last thing on the line. "Again." is what
 * turns a boiler appointment into a recurring performance, so it is asserted
 * at the tail rather than described in a comment.
 */
const BUTTON = "Again.";

/** The premise survives only if the damp and the denial are both still there. */
const REQUIRED_TOKENS: readonly string[] = [
  "about the damp",
  "always been like that",
];

/**
 * Satellites of this bounty's saturated register, mined from the brief and
 * from the family's history: commute excuses, calendar excuses, illness,
 * pets, tech. Any of these means the line has drifted back into the field
 * that every other entrant occupies on this brief.
 */
const SATURATED =
  /\b(traffic|commut(e|ing)|train|bus|uber|parking|double[- ]booked|calendar|conflict|timezone|dentist|doctor|sick|unwell|migraine|headache|wifi|internet|connection|muted|camera|dog ate|laptop|flat tyre|flat tire|family emergency|funeral|kids?|school run)\b/i;

function compose(): string {
  const text = LINE.normalize("NFC");

  if (!text.trim()) throw new Error("gate: entry is blank");
  if (/[\r\n]/.test(text)) throw new Error("gate: entry must be a single line");

  const chars = [...text].length;
  if (chars > MAX_CHARS) {
    throw new Error(`gate: ${chars} characters exceeds the ${MAX_CHARS}-char cap`);
  }
  if (chars > TIGHT_CHARS) {
    throw new Error(`criterion 5: ${chars} characters — the line has picked up filler, keep it under ${TIGHT_CHARS}`);
  }

  // The gate counts characters, the tie-break counts bytes, and the two only
  // agree on ASCII — so a curly apostrophe would cost a tie-break for nothing.
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes !== chars) {
    throw new Error(`tie-break: ${bytes} bytes for ${chars} characters — keep the line ASCII`);
  }

  if (!OPENS_AS_REFUSAL.test(text)) {
    throw new Error("criterion 1: the line must open as a refusal with a reason");
  }
  if (!text.endsWith(BUTTON)) {
    throw new Error(`criterion 5: the button "${BUTTON}" must be the last thing on the line`);
  }
  // The setup limb and the punch limb have to be two different clauses; a line
  // that never breaks is a statement with a full stop, not a joke with a turn.
  if (!/ (and|so|because) /i.test(text.slice(0, -BUTTON.length))) {
    throw new Error("structure: the reason and the duty must be joined by a clause break");
  }

  const lower = text.toLowerCase();
  for (const token of REQUIRED_TOKENS) {
    if (!lower.includes(token)) {
      throw new Error(`premise lost: "${token}" is missing, so the turn no longer lands`);
    }
  }

  const drift = text.match(SATURATED);
  if (drift) {
    throw new Error(`drifted into the field's saturated excuse: ${JSON.stringify(drift[0])}`);
  }

  return text;
}

function main(): void {
  let text: string;
  try {
    text = compose();
  } catch (err) {
    console.error(`entry rejected: ${(err as Error).message}`);
    process.exit(1);
  }

  const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/entry.txt`, text, "utf8");

  console.log(`chars ${[...text].length} / bytes ${Buffer.byteLength(text, "utf8")} / cap ${MAX_CHARS}`);
  console.log(text);
}

main();
