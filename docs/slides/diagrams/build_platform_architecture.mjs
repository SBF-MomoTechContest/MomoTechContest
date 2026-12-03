import { writeFileSync } from "node:fs";
import { execFileSync as execFile } from "node:child_process";
import { Diagram, icon, stage, band, endpoint, ossBox, phantom, renderTree } from "drawio-ai-kit";

const d = new Diagram("pipeline", { iconSize: 48 });

const architecture = phantom("architecture", "", { dir: "row", gap: 38, align: "top", header: 0 }, [
  endpoint("clients", "NGƯỜI DÙNG\n\nMobile-first\nAdmin desktop-first", { w: 165, h: 110 }),
  stage("front", 0, "GIAO DIỆN", [
    ossBox("react", "React\nUI component", { w: 132, h: 66 }),
    ossBox("vite", "Vite\nbuild frontend", { w: 132, h: 66 }),
  ], { dir: "col", gap: 18 }),
  stage("api", 1, "API & ORCHESTRATION", [
    ossBox("fastapi", "FastAPI\nREST contract", { w: 148, h: 66 }),
    ossBox("pydantic", "Pydantic\nschema · validation", { w: 148, h: 66 }),
  ], { dir: "col", gap: 18 }),
  stage("medallion", 2, "MEDALLION DATA", [
    ossBox("bronze", "BRONZE\ndữ liệu gốc", { w: 142, h: 58 }),
    ossBox("silver", "SILVER\nchuẩn hoá", { w: 142, h: 58 }),
    ossBox("gold", "GOLD\nmetric đã duyệt", { w: 142, h: 58 }),
  ], { dir: "col", gap: 14 }),
  stage("ml", 3, "ML SERVICE", [
    ossBox("behavior", "Behavior model", { w: 146, h: 52 }),
    ossBox("forecast", "Forecast bundle", { w: 146, h: 52 }),
    ossBox("impact", "Impact policy", { w: 146, h: 52 }),
  ], { dir: "col", gap: 14 }),
  endpoint("outputs", "ĐẦU RA\n\nBáo cáo cá nhân\nDynamic dashboard", { w: 165, h: 110 }),
]);

const toolchain = band("toolchain", "CÔNG CỤ BUILD, ML VÀ TRIỂN KHAI", [
  icon("github", "github", "GitHub\nsource · CI/CD"),
  icon("docker", "docker", "Docker\ncontainer"),
  ossBox("python", "Python 3.12\nFastAPI · ML runtime", { w: 178, h: 72 }),
  ossBox("ml_libs", "LightGBM · scikit-learn\npandas · joblib", { w: 205, h: 72 }),
  ossBox("deploy", "Đích triển khai\nRender / Docker host", { w: 190, h: 72 }),
], { gap: 54, pad: 20 });

const controls = band("controls", "ĐIỀU KIỆN ĐỂ DEPLOY THẬT", [
  ossBox("artifact", "Model bundle\nchecksum + preload", { w: 190, h: 66 }),
  ossBox("health", "Health checks\nlive + ready", { w: 190, h: 66 }),
  ossBox("storage", "Demo: SQLite\nProduction: PostgreSQL + auth", { w: 240, h: 66 }),
  ossBox("security", "Non-root · read-only FS\nsecret manager", { w: 220, h: 66 }),
], { gap: 42, pad: 18 });

const tree = phantom("root", "", { dir: "col", gap: 34, align: "left", header: 0, pad: 8 }, [
  architecture,
  toolchain,
  controls,
]);

renderTree(d, tree, [44, 82]);
d.title("FinPath — Kiến trúc, công cụ và đường triển khai");

d.link("clients", "react", "tương tác", { step: 1, flow: true });
d.link("react", "fastapi", "HTTPS / JSON", { step: 2, flow: true });
d.link("fastapi", "bronze", "ghi nhận", { step: 3, flow: true });
d.link("bronze", "silver", "làm sạch", { step: 4, dir: "TB", flow: true });
d.link("silver", "gold", "tổng hợp", { step: 5, dir: "TB", flow: true });
d.link("gold", "behavior", "feature", { step: 6, flow: true });
d.link("behavior", "forecast", "context", { step: 7, dir: "TB", flow: true });
d.link("forecast", "impact", "baseline", { step: 8, dir: "TB", flow: true });
d.link("impact", "outputs", "report / insight", { step: 9, flow: true });
d.link("vite", "react", "build", { dash: true, dir: "TB" });
d.link("pydantic", "fastapi", "validate", { dash: true, dir: "TB" });
d.link("github", "docker", "build", { dash: true });
d.link("docker", "deploy", "publish", { dash: true });
d.link("python", "api", "", { dash: true, dir: "TB", route: { es: "T", en: "B" } });
d.link("ml_libs", "ml", "", { dash: true, dir: "TB", route: { es: "T", en: "B" } });

const res = d.validate();
console.log("VALIDATE:", JSON.stringify({ ok: res.ok, errors: res.errors, warnings: res.warnings, advice: res.audit.advice }));
writeFileSync(new URL("./platform_architecture.drawio", import.meta.url), d.mxfile("Platform architecture"));

const cli = (args) => process.env.DRAWIO_AI_CLI
  ? execFile(process.execPath, [process.env.DRAWIO_AI_CLI, ...args], { encoding: "utf8" })
  : execFile("drawio-ai", args, { encoding: "utf8" });
const file = new URL("./platform_architecture.drawio", import.meta.url).pathname;
try {
  console.log(cli(["render", file, "--check", "-o", file + ".png"]).trim());
} catch (error) {
  console.error("RENDER-SKIPPED:", String(error.message).split("\n")[0]);
}
