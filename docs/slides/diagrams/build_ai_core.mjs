import { writeFileSync } from "node:fs";
import { execFileSync as execFile } from "node:child_process";
import { Diagram, stage, band, endpoint, ossBox, phantom, renderTree } from "drawio-ai-kit";

const d = new Diagram("pipeline");

const pipeline = phantom("main", "", { dir: "row", gap: 34, align: "top", header: 0 }, [
  endpoint("tx", "ĐẦU VÀO\n\nLịch sử giao dịch\nsố tiền · chiều tiền · thời điểm", { w: 170, h: 112 }),
  stage("s_data", 0, "1 · DỮ LIỆU", [
    ossBox("clean", "Chuẩn hoá\nkiểm tra chất lượng", { w: 142, h: 72 }),
  ]),
  stage("s_behavior", 1, "2 · KHÁC BIỆT HÀNH VI", [
    ossBox("behavior", "LightGBM Quantile\n+ Adaptive Conformal", { w: 158, h: 72 }),
  ]),
  stage("s_forecast", 2, "3 · DỰ BÁO", [
    ossBox("forecast", "Dòng tiền quan sát\n7 · 14 · 30 ngày", { w: 148, h: 72 }),
  ]),
  stage("s_impact", 3, "4 · MÔ PHỎNG TÁC ĐỘNG", [
    ossBox("impact", "Nếu giao dịch xảy ra\ntỷ trọng chi · số ngày chi", { w: 166, h: 72 }),
  ]),
  stage("s_policy", 4, "5 · POLICY", [
    ossBox("policy", "Impact quyết định cảnh báo\nBehavior bổ sung ngữ cảnh", { w: 172, h: 72 }),
  ]),
  stage("s_explain", 5, "6 · GIẢI THÍCH", [
    ossBox("explain", "Báo cáo theo dữ kiện\nKế hoạch 14 · 30 ngày", { w: 166, h: 72 }),
  ]),
  endpoint("report", "ĐẦU RA\n\nCảnh báo / báo cáo\nNgười dùng tự quyết định", { w: 166, h: 112 }),
]);

const agents = band("agents", "LLM BỊ GIỚI HẠN — KHÔNG TẠO SỐ, KHÔNG TỰ QUYẾT ĐỊNH", [
  ossBox("planner", "Planning Agent\nchọn insight và action\ntừ danh sách được duyệt", { w: 220, h: 76 }),
  ossBox("copy", "Copy Agent\nviết lại bằng ngôn ngữ đời thường\nkhông thay đổi dữ kiện", { w: 230, h: 76 }),
  ossBox("guard", "Guardrails\nschema cố định · metric cho phép\nfallback deterministic", { w: 230, h: 76 }),
], { gap: 44, pad: 18 });

const evidence = band("evidence", "BẰNG CHỨNG BACKTEST", [
  ossBox("latency", "Độ trễ model\n144–171 ms", { w: 180, h: 66, bold: true }),
  ossBox("m_behavior", "Behavior\nalert 4,99% · recall 3× 54,53%", { w: 230, h: 66 }),
  ossBox("m_forecast", "Forecast coverage\n7d 86,06% · 14d 78,61% · 30d 78,70%", { w: 290, h: 66 }),
  ossBox("m_impact", "Impact policy\nprecision 29,49% · lift 2,95×", { w: 230, h: 66 }),
], { gap: 34, pad: 18 });

const tree = phantom("root", "", { dir: "col", gap: 34, align: "left", header: 0, pad: 8 }, [
  pipeline,
  agents,
  evidence,
]);

renderTree(d, tree, [44, 82]);
d.title("FinPath — Lõi AI: từ giao dịch đến giải thích");

d.link("tx", "clean", "giao dịch", { step: 1, flow: true });
d.link("clean", "behavior", "đặc trưng", { step: 2, flow: true });
d.link("behavior", "forecast", "ngữ cảnh", { step: 3, flow: true });
d.link("forecast", "impact", "baseline", { step: 4, flow: true });
d.link("impact", "policy", "mức tác động", { step: 5, flow: true });
d.link("policy", "explain", "quyết định", { step: 6, flow: true });
d.link("explain", "report", "nội dung", { step: 7, flow: true });
d.link("planner", "policy", "", { dash: true, dir: "TB", route: { es: "T", en: "B" } });
d.link("copy", "explain", "", { dash: true, dir: "TB", route: { es: "T", en: "B" } });
d.link("guard", "planner", "ràng buộc", { dash: true });
d.link("guard", "copy", "ràng buộc", { dash: true });

const res = d.validate();
console.log("VALIDATE:", JSON.stringify({ ok: res.ok, errors: res.errors, warnings: res.warnings, advice: res.audit.advice }));
writeFileSync(new URL("./ai_core_pipeline.drawio", import.meta.url), d.mxfile("AI core pipeline"));

const cli = (args) => process.env.DRAWIO_AI_CLI
  ? execFile(process.execPath, [process.env.DRAWIO_AI_CLI, ...args], { encoding: "utf8" })
  : execFile("drawio-ai", args, { encoding: "utf8" });
const file = new URL("./ai_core_pipeline.drawio", import.meta.url).pathname;
try {
  console.log(cli(["render", file, "--check", "-o", file + ".png"]).trim());
} catch (error) {
  console.error("RENDER-SKIPPED:", String(error.message).split("\n")[0]);
}
