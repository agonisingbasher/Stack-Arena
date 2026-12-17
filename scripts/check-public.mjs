// Scan only tracked text and the production output. Never echo matched values.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
for (const path of readdirSync("dist", { recursive: true }))
  if (/\.(js|html|css|json|map)$/.test(path)) files.push("dist/" + path);
const rules = [
  /sb_secret_[\w-]{10,}/,
  /eyJ[\w-]+\.[\w-]+\.[\w-]{10,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /gh[pousr]_\w{20,}|github_pat_[\w]{24,}/,
  /postgres(?:ql)?:\/\/[^\s/]+:[^\s/]+@/i,
  /(?:service_role|supabase_secret_key|jwt_secret|database_password)["']?\s*[:=]\s*["']?[\w.-]{12,}/i,
];
for (const file of files) {
  const text = readFileSync(file, "utf8");
  if (rules.some((re) => re.test(text)))
    throw Error("Possible credential in " + file);
  if (
    file.startsWith("dist/") &&
    /\bservice_role\b|arena\.answer_keys|insert into arena\.questions/i.test(
      text,
    )
  )
    throw Error("Private server material in " + file);
}
console.log("Public artifact guard passed:", files.length, "files");
