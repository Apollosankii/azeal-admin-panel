import fs from "fs";
import path from "path";

function walk(dir, files = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p, files);
    else if (p.endsWith(".tsx")) files.push(p);
  }
  return files;
}

const root = path.resolve("apps/admin/src");
const skip = new Set([
  path.join(root, "components/ui/badge.tsx"),
  path.join(root, "lib/contrast-classes.ts"),
]);

const replacements = [
  ["text-muted-foreground", "text-[#475569] dark:text-muted-foreground"],
  ["hover:bg-muted/60", "hover:bg-[#F8FAFC] dark:hover:bg-muted/60"],
  ["hover:bg-muted/50", "hover:bg-[#F8FAFC] dark:hover:bg-muted/50"],
  ["hover:bg-muted/70", "hover:bg-[#F8FAFC] dark:hover:bg-muted/70"],
  ['className="border-b bg-muted"', 'className="border-b bg-[#F8FAFC] dark:bg-muted"'],
  ["text-green-600", "text-[#16A34A] dark:text-emerald-400"],
  ["text-yellow-600", "text-[#D97706] dark:text-amber-400"],
  ["bg-primary/5", "bg-[#EFF6FF] dark:bg-primary/5"],
  ["bg-muted/30", "bg-[#F8FAFC] dark:bg-muted/30"],
];

let changed = 0;
for (const file of walk(root)) {
  if (skip.has(file)) continue;
  let content = fs.readFileSync(file, "utf8");
  const original = content;
  for (const [from, to] of replacements) {
    content = content.split(from).join(to);
  }
  // table header cells without color
  content = content.replace(
    /className="text-left p-4 font-medium"/g,
    'className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground"'
  );
  content = content.replace(
    /className="text-left p-3 font-medium"/g,
    'className="text-left p-3 font-medium text-[#111827] dark:text-muted-foreground"'
  );
  if (content !== original) {
    fs.writeFileSync(file, content);
    changed++;
  }
}
console.log(`Updated ${changed} files`);
