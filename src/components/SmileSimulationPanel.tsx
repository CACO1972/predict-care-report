import { useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ImageIcon } from "lucide-react";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

export default function SmileSimulationPanel() {
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [scope, setScope] = useState<"single" | "multiple" | "full">("single");
  const [region, setRegion] = useState("");
  async function choosePhoto(file?: File) {
    setPhoto(null); setError("");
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
  function clear() {
    setPhoto(null); setError(""); setRegion(""); setScope("single");
    if (input.current) input.current.value = "";
  }
  return (
    <Card className="p-5 space-y-4 border-primary/30 bg-gradient-to-br from-background via-primary/5 to-background">
      <div className="flex gap-3 items-center"><ImageIcon className="w-6 h-6 text-primary" /><div>
        <h3 className="font-bold">Preparación de visualización estética</h3>
        <p className="text-xs text-muted-foreground">Prototipo local. No se envían fotografías ni información fuera del navegador.</p>
      </div></div>
      <p className="text-sm text-muted-foreground">Selecciona una fotografía clínica en color, no una radiografía. Esta sección permite preparar la revisión clínica. El laboratorio separado permite ensayos manuales y trazado facial sin enviar imágenes.</p>
      <label className="block text-sm font-medium">Fotografía clínica
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
          onChange={e => void choosePhoto(e.target.files?.[0])} className="block w-full mt-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary/15 file:px-3 file:py-2 file:text-primary" />
      </label>
      <label className="block text-sm font-medium">Alcance de rehabilitación
        <select value={scope} disabled={busy} onChange={e => setScope(e.target.value as typeof scope)} className="block mt-1 w-full rounded-lg border bg-background p-2">
          <option value="single">Un diente ausente</option><option value="multiple">Varios dientes ausentes</option><option value="full">Arcada a evaluar</option>
        </select>
      </label>
      <label className="block text-sm font-medium">Zona a visualizar
        <input value={region} disabled={busy} maxLength={180} onChange={e => setRegion(e.target.value)}
          placeholder="Ej.: incisivo central superior ausente" className="block mt-1 w-full rounded-lg border bg-background p-2" />
      </label>
      {photo && <figure><img src={photo} alt="Fotografía original sin editar" className="w-full rounded-lg object-contain max-h-80 bg-muted/30" /><figcaption className="text-xs text-muted-foreground mt-1">Original, vista previa local</figcaption></figure>}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <p className="text-xs text-muted-foreground">En una rehabilitación unitaria, la referencia es el diente homólogo y su nivel incisal. Se busca conservar rostro, anatomía, color natural y dientes vecinos.</p>
      <div className="flex flex-wrap gap-2 items-center">{busy && <Loader2 className="w-4 h-4 animate-spin" />}
      <Button type="button" variant="outline" disabled={busy} onClick={clear}>Borrar fotografía</Button></div>
      <a href="/estetica-lab.html" target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Abrir laboratorio Estética Facial 2.0</a>
      <p className="text-xs text-muted-foreground">El laboratorio es una revisión manual independiente; no genera una predicción por IA. No se transfiere la foto seleccionada en este panel.</p>
    </Card>
  );
}
