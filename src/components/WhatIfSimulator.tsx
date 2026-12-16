import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Sparkles, RotateCcw, Info } from "lucide-react";
import { getScenarioOptions, compareScenario, type ScenarioContext, type ScenarioAction } from "@/utils/whatIfScenario";

interface WhatIfSimulatorProps {
  currentProbability: number;
  context?: ScenarioContext;
}

const WhatIfSimulator = ({ currentProbability, context }: WhatIfSimulatorProps) => {
  const [selected, setSelected] = useState<ScenarioAction[]>([]);
  const signature = JSON.stringify(context ?? null);
  useEffect(() => { setSelected([]); }, [signature, currentProbability]);
  const actions = getScenarioOptions(context?.answers ?? {});
  const applicable = selected.filter(id => actions.some(a => a.id === id));
  const result = context ? compareScenario(context, currentProbability, applicable) : null;
  const needsPeriodontalReview = context?.answers.toothLossCause === "periodontitis" ||
    context?.answers.gumBleeding === "frequently" || context?.answers.gumBleeding === "sometimes";
  return (
    <Card className="p-5 space-y-5 border-primary/20 bg-gradient-to-br from-background via-primary/5 to-background">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-primary/15 p-3"><Sparkles className="w-5 h-5 text-primary" /></div>
        <div className="flex-1">
          <h3 className="font-bold text-foreground">¿Qué pasaría si...?</h3>
          <p className="text-xs text-muted-foreground">Explora un escenario hipotético de preparación clínica.</p>
        </div>
        {applicable.length > 0 && <Button type="button" variant="ghost" size="sm" onClick={() => setSelected([])}><RotateCcw className="w-4 h-4 mr-1" /> Reiniciar</Button>}
      </div>
      {actions.length === 0 ? <p className="text-sm text-muted-foreground">No hay cambios simulables identificados en tus respuestas. Tu dentista puede revisar los antecedentes y las medidas de preparación.</p> :
      <div className="space-y-2">
        {actions.map(a => (
          <div key={a.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-muted/20">
            <div><p className="text-sm font-semibold">{a.label}</p><p className="text-xs text-muted-foreground">{a.detail}</p></div>
            <Switch aria-label={a.label} checked={applicable.includes(a.id)} onCheckedChange={value => setSelected(prev => value ? [...prev.filter(id => id !== a.id), a.id] : prev.filter(id => id !== a.id))} />
          </div>
        ))}
      </div>}
      {result && actions.length > 0 ? (
        <div className="grid grid-cols-2 gap-3" aria-live="polite">
          <div className="rounded-xl bg-muted/40 border p-4 text-center">
            <p className="text-xs text-muted-foreground">Estimación actual</p>
            <p className="text-2xl font-bold">{result.baseline}%</p>
          </div>
          <div className="rounded-xl border border-primary/30 bg-primary/10 p-4 text-center">
            <p className="text-xs text-muted-foreground">Escenario del modelo</p>
            <p className="text-2xl font-bold text-primary">{result.scenario}%</p>
            {applicable.length > 0 && <p className="text-xs text-muted-foreground">{result.delta >= 0 ? "+" : ""}{result.delta.toFixed(1)} puntos porcentuales</p>}
          </div>
        </div>
      ) : actions.length > 0 ? (
        <p className="text-sm text-muted-foreground rounded-xl border p-3">No hay antecedentes suficientes para recalcular de forma comparable. Las medidas seleccionadas son educativas; no se estimará un cambio numérico.</p>
      ) : null}
      {needsPeriodontalReview && <p className="text-sm text-muted-foreground">La salud periodontal requiere evaluación y, cuando corresponda, estabilización profesional. No se simula la desaparición de una enfermedad a partir de un cambio de respuesta.</p>}
      <div className="flex gap-2 items-start text-xs text-muted-foreground"><Info className="w-4 h-4 shrink-0 mt-0.5" /><p>Escenario matemático del modelo ImplantX con respuestas modificadas; no representa un efecto causal, una promesa de éxito ni una indicación clínica. Los cambios de tratamiento deben confirmarse con el profesional. <a className="underline" href="https://doi.org/10.1111/jcpe.13823" target="_blank" rel="noreferrer">Guía clínica EFP</a>.</p></div>
    </Card>
  );
};
export default WhatIfSimulator;
