import type { DensityProAnswers, ImplantXAnswers } from "@/types/questionnaire";
import { calculateRiskAssessment } from "./riskCalculation";

export type ScenarioAction = "smoking" | "diabetes" | "bruxismGuard" | "oralHygiene";
export interface ScenarioContext {
  answers: Partial<ImplantXAnswers>;
  densityAnswers: DensityProAnswers | null;
  age?: number;
}
export interface ScenarioOption {
  id: ScenarioAction;
  label: string;
  detail: string;
}
export function getScenarioOptions(a: Partial<ImplantXAnswers>): ScenarioOption[] {
  const result: ScenarioOption[] = [];
  if (a.smoking === "less-10" || a.smoking === "10-plus")
    result.push({ id: "smoking", label: "Dejar de fumar", detail: "Explora un escenario sin consumo de tabaco." });
  if (a.diabetes === "uncontrolled")
    result.push({ id: "diabetes", label: "Mejorar el control de la diabetes", detail: "El escenario supone control confirmado por el equipo médico." });
  if (a.bruxism === "yes" && a.bruxismGuard === "no")
    result.push({ id: "bruxismGuard", label: "Uso de férula indicada por el dentista", detail: "Explora el escenario con protección oclusal prescrita." });
  if (a.oralHygiene === "less-once" || a.oralHygiene === "once")
    result.push({ id: "oralHygiene", label: "Mejorar la higiene oral", detail: "Explora la categoría de higiene más favorable del cuestionario." });
  return result;
}
export function applyScenario(answers: Partial<ImplantXAnswers>, selected: readonly ScenarioAction[]) {
  const next = { ...answers, implantZones: answers.implantZones?.slice() };
  const allowed = new Set(getScenarioOptions(answers).map(o => o.id));
  const enabled = (key: ScenarioAction) => allowed.has(key) && selected.includes(key);
  if (enabled("smoking")) next.smoking = "no";
  if (enabled("diabetes")) next.diabetes = "controlled";
  if (enabled("bruxismGuard")) next.bruxismGuard = "yes";
  if (enabled("oralHygiene")) next.oralHygiene = "twice-plus";
  return next;
}
export function hasScenarioInputs(c: ScenarioContext): boolean {
  const a = c.answers;
  return typeof c.age === "number" && Number.isFinite(c.age) && c.age >= 18 &&
    ["no", "less-10", "10-plus"].includes(a.smoking ?? "") &&
    ["no", "controlled", "uncontrolled"].includes(a.diabetes ?? "") &&
    ["no", "unsure", "yes"].includes(a.bruxism ?? "") &&
    (a.bruxism !== "yes" || ["yes", "no"].includes(a.bruxismGuard ?? "")) &&
    ["no", "success", "failed"].includes(a.implantHistory ?? "") &&
    ["cavity", "periodontitis", "trauma", "other"].includes(a.toothLossCause ?? "") &&
    ["less-1", "1-3", "more-3"].includes(a.toothLossTime ?? "") &&
    ["never", "sometimes", "frequently"].includes(a.gumBleeding ?? "") &&
    ["less-once", "once", "twice-plus"].includes(a.oralHygiene ?? "") &&
    Array.isArray(a.implantZones) && a.implantZones.length > 0 &&
    a.implantZones.every(z => /^[1-4][1-8]$/.test(z));
}
export function compareScenario(context: ScenarioContext, current: number, selected: readonly ScenarioAction[]) {
  if (!hasScenarioInputs(context) || !Number.isFinite(current)) return null;
  const base = calculateRiskAssessment(context.densityAnswers, context.answers as ImplantXAnswers, context.age);
  // Do not compare different baselines/versions or incomplete inputs.
  if (Math.abs(base.successProbability - current) > 0.05) return null;
  const next = calculateRiskAssessment(context.densityAnswers, applyScenario(context.answers, selected) as ImplantXAnswers, context.age);
  if (!Number.isFinite(next.successProbability)) return null;
  return { baseline: base.successProbability, scenario: next.successProbability, delta: next.successProbability - base.successProbability };
}
