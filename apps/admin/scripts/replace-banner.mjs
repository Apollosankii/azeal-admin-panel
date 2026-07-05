import fs from "fs";
import path from "path";

const dir = path.resolve("apps/admin/src/routes");
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".tsx")) continue;
  const p = path.join(dir, f);
  let c = fs.readFileSync(p, "utf8");
  if (!c.includes("MockDataNotice")) continue;
  c = c.replace(
    'import { MockDataNotice } from "@/components/shared/MockDataNotice";',
    'import { DataSourceBanner } from "@/components/shared/DataSourceBanner";'
  );
  c = c.replace(/<MockDataNotice \/>/g, "<DataSourceBanner />");
  fs.writeFileSync(p, c);
  console.log("updated", f);
}
