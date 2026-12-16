// Node 22.13+ (stripTypeScriptTypes); no secrets or patient data.
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { stripTypeScriptTypes } from "node:module";
const dir = await mkdtemp(join(tmpdir(), "implantx-scenario-"));
try {
  const risk = (await readFile(new URL("../src/utils/riskCalculation.ts", import.meta.url), "utf8")).replace(/import \{ DensityProAnswers, ImplantXAnswers, AssessmentResult, RiskFactor, Recommendation \} from "@\/types\/questionnaire";/, "");
  const scenario = (await readFile(new URL("../src/utils/whatIfScenario.ts", import.meta.url), "utf8")).replace('"./riskCalculation"', '"./riskCalculation.mjs"');
  await writeFile(join(dir,"riskCalculation.mjs"), stripTypeScriptTypes(risk));
  await writeFile(join(dir,"whatIfScenario.mjs"), stripTypeScriptTypes(scenario));
  const { calculateRiskAssessment } = await import(pathToFileURL(join(dir,"riskCalculation.mjs")).href);
  const { compareScenario, getScenarioOptions, applyScenario } = await import(pathToFileURL(join(dir,"whatIfScenario.mjs")).href);
  const answers = { smoking:"10-plus", diabetes:"uncontrolled", bruxism:"yes", bruxismGuard:"no", implantHistory:"no", toothLossCause:"periodontitis", toothLossTime:"1-3", gumBleeding:"frequently", looseTeethLoss:"1-2", oralHygiene:"once", implantZones:["11","21"], teethToReplace:"1-2" };
  const context = { answers, densityAnswers:null, age:55 };
  const baseline = calculateRiskAssessment(null, answers, 55).successProbability;
  assert.equal(getScenarioOptions(answers).length,4);
  assert.equal(compareScenario(context,baseline,[]).delta,0);
  const scenarioAnswers = applyScenario(answers,["smoking","diabetes","bruxismGuard","oralHygiene"]);
  assert.equal(answers.diabetes,"uncontrolled");
  assert.equal(answers.gumBleeding,scenarioAnswers.gumBleeding);
  assert.equal(answers.toothLossCause,scenarioAnswers.toothLossCause);
  assert.equal(scenarioAnswers.diabetes,"controlled");
  assert.equal(compareScenario(context,baseline,["smoking","diabetes","bruxismGuard","oralHygiene"]).scenario,calculateRiskAssessment(null,scenarioAnswers,55).successProbability);
  assert.equal(compareScenario(context,baseline+1,["smoking"]),null);
  assert.equal(compareScenario({...context,answers:{...answers,implantZones:[]}},baseline,["smoking"]),null);
  assert.equal(compareScenario({...context,age:undefined},baseline,["smoking"]),null);
  assert.equal(getScenarioOptions({...answers,smoking:"no", diabetes:"controlled", bruxismGuard:"yes",oralHygiene:"twice-plus"}).length,0);
  assert.equal(getScenarioOptions({}).length,0);
  console.log("PASS: escenarios, consistencia con motor, inmutabilidad, antecedentes incompletos y reset. No es una validacion clinica.");
} finally { await rm(dir,{recursive:true,force:true}); }
