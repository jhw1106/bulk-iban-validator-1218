import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

// Bulk IBAN validation in a single pass over the input bytes, with no
// per-line string allocation until the answer line is emitted. Per line
// we keep the first 34 non-space
// characters (upper-cased) in a reused buffer, count the rest, and flag
// any character that breaks /^[A-Z]{2}\d{2}[A-Z0-9]+$/.
function solve(buf) {
  const out = [];
  const keep = new Uint8Array(34);
  let len = 0; // non-space characters on this line
  let bad = false;
  let first = 0;
  let second = 0;

  const finishLine = () => {
    const aLetter = first >= 65 && first <= 90;
    const bLetter = second >= 65 && second <= 90;
    if (len < 2 || !aLetter || !bLetter) {
      out.push("XX INVALID\n");
    } else {
      let valid = false;
      if (!bad && len >= 15 && len <= 34) {
        // Checksum: characters 4..end then 0..3, letters worth 10..35.
        let rem = 0;
        for (let i = 4; i < len; i++) {
          const c = keep[i];
          rem = c <= 57 ? (rem * 10 + c - 48) % 97 : (rem * 100 + c - 55) % 97;
        }
        for (let i = 0; i < 4; i++) {
          const c = keep[i];
          rem = c <= 57 ? (rem * 10 + c - 48) % 97 : (rem * 100 + c - 55) % 97;
        }
        valid = rem === 1;
      }
      out.push(
        String.fromCharCode(first, second) + (valid ? " VALID\n" : " INVALID\n"),
      );
    }
    len = 0;
    bad = false;
    first = 0;
    second = 0;
  };

  for (let i = 0; i < buf.length; i++) {
    let c = buf[i];
    if (c === 10) {
      finishLine();
      continue;
    }
    if (c === 32) continue;
    if (c >= 97 && c <= 122) c -= 32;
    if (len === 0) first = c;
    else if (len === 1) second = c;
    if (len < 34) keep[len] = c;
    if (len < 2) {
      if (c < 65 || c > 90) bad = true;
    } else if (len < 4) {
      if (c < 48 || c > 57) bad = true;
    } else if (!((c >= 48 && c <= 57) || (c >= 65 && c <= 90))) {
      bad = true;
    }
    len++;
  }
  if (len > 0 || (buf.length > 0 && buf[buf.length - 1] !== 10)) finishLine();
  return out.join("");
}

let infile = null;
try {
  for (const name of readdirSync("/input")) {
    if (name.endsWith(".in")) {
      infile = name;
      break;
    }
  }
} catch {}
if (infile === null) {
  process.stdout.write(solve(readFileSync(0)));
} else {
  const result = solve(readFileSync("/input/" + infile));
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/" + infile.slice(0, -3) + ".out", result);
}
