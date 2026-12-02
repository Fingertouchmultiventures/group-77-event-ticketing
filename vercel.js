import fs from "node:fs";
import path from "node:path";

export default function handler(req, res) {
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(fs.readFileSync(path.join(process.cwd(), "public/index.html"), "utf-8"));
}
