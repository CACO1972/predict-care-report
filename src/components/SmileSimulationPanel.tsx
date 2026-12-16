import { useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ImageIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

export default function SmileSimulationPanel() {
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [output, setOutput] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [scope, setScope] = useState<"single" | "multiple" | "full">("single");
  const [region, setRegion] = useState("");
  async function choosePhoto(file?: File) {
    setPhoto(null); setOutput(null); setConsent(false); setError("");
    if (!file) return;
    if (!allowedTypes.includes(file.type) || file.size > MAX_PHOTO_BYTES || file.size === 0) {
      setError("Selecciona una fotografía JPEG, PNG o WebP de hasta 5 MB."); return;
    }
    setBusy(true);
    try {
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error());
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const image = new Image();
      await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = reject; image.src = data; });
      if (image.width < 320 || image.height < 320) throw new Error("Usa una foto nítida de al menos 320 × 320 píxeles.");
      setPhoto(data);
    } catch (e) { setError(e instanceof Error && e.message ? e.message : "No se pudo leer la fotografía."); }
    finally { setBusy(false); }
  }
  async function generate() {
    if (!photo || !consent || !region.trim() || busy) return;
    setBusy(true); setOutput(null); setError("");
    try {
      const { data, error: fnError } = await supabase.functions.invoke("simulate-smile", {
        body: { imageUrl: photo, imageType: "clinical-photo", consent: true, scope, region: region.trim() }
      });
      if (fnError || !data?.success || typeof data.simulatedImageUrl !== "string") throw new Error(data?.error || "Servicio de simulación no disponible. Inténtalo más tarde.");
      setOutput(data.simulatedImageUrl);
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo generar una visualización."); }
    finally { setBusy(false); }
  }
  function clear() {
    setPhoto(null); setOutput(null); setConsent(false); setError(""); setRegion(""); setScope("single");
    if (input.current) input.current.value = "";
  }
  return (
    <Card className="p-5 space-y-4 border-primary/30 bg-gradient-to-br from-background via-primary/5 to-background">
      <div className="flex gap-3 items-center"><ImageIcon className="w-6 h-6 text-primary" /><div>
        <h3 className="font-bold">Visualización estética</h3>
        <p className="text-xs text-muted-foreground">Prototipo experimental · resultado sin validar clínicamente.</p>
      </div></div>
      <p className="text-sm text-muted-foreground">Sube una foto clínica en color de tu sonrisa o de la zona a rehabilitar. No subas radiografías. El resultado es una ilustración orientativa, no una promesa de cómo quedarás.</p>
      <label className="block text-sm font-medium">Fotografía clínica
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
          onChange={e => void choosePhoto(e.target.files?.[0])} className="block w-full mt-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary/15 file:px-3 file:py-2 file:text-primary" />
      </label>
      <label className="block text-sm font-medium">Alcance de rehabilitación
        <select value={scope} disabled={busy} onChange={e => { setScope(e.target.value as typeof scope); setOutput(null); }} className="block mt-1 w-full rounded-lg border bg-background p-2">
          <option value="single">Un diente ausente</option><option value="multiple">Varios dientes ausentes</option><option value="full">Arcada a evaluar</option>
        </select>
      </label>
      <label className="block text-sm font-medium">Zona a visualizar
        <input value={region} disabled={busy} maxLength={180} onChange={e => { setRegion(e.target.value); setOutput(null); }}
          placeholder="Ej.: incisivo central superior ausente" className="block mt-1 w-full rounded-lg border bg-background p-2" />
      </label>
      {photo && <div className="grid sm:grid-cols-2 gap-3">
        <figure><img src={photo} alt="Fotografía original sin editar" className="w-full rounded-lg object-contain max-h-80 bg-muted/30" /><figcaption className="text-xs text-muted-foreground mt-1">Original</figcaption></figure>
        {output && <figure><img src={output} alt="Visualización estética generada, pendiente de revisión" className="w-full rounded-lg object-contain max-h-80 bg-muted/30" /><figcaption className="text-xs text-muted-foreground mt-1">Simulación experimental, no resultado real</figcaption></figure>}
      </div>}
      <label className="flex gap-2 items-start text-sm text-muted-foreground">
        <input type="checkbox" checked={consent} disabled={!photo || busy} onChange={e => setConsent(e.target.checked)} className="mt-1" />
        Confirmo que es una fotografía clínica autorizada y consiento su procesamiento por el servicio de IA para generar esta visualización. No se envía mi nombre.
      </label>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2"><Button type="button" disabled={!photo || !consent || !region.trim() || busy} onClick={() => void generate()}>{busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}{busy ? "Procesando..." : "Generar visualización"}</Button>
      <Button type="button" variant="outline" disabled={busy} onClick={clear}>Borrar fotografía</Button></div>
      <p className="text-xs text-muted-foreground">La herramienta intenta conservar color, rostro y dentición vecina. La IA generativa no garantiza conservación exacta de píxeles ni adaptación protésica. Tu especialista debe revisar el resultado.</p>
    </Card>
  );
}
