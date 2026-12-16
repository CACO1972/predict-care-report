import { 
  Crown, Book, CheckCircle2, CreditCard, ImageIcon, Wand2
} from "lucide-react";
import { cn } from "@/lib/utils";
import UrgencyCounter from "./UrgencyCounter";

interface PremiumReportSectionProps {
  patientName?: string;
  uploadedImage?: string | null;
  pronosticoLabel?: string;
}

const PremiumReportSection = (_props: PremiumReportSectionProps) => {
  const premiumFeatures = [
    {
      icon: Book,
      title: "Guía Completa del Paciente",
      description: "Ebook: \"Todo lo que debes saber antes de colocarte implantes\"",
      highlight: true
    },
    {
      icon: ImageIcon,
      title: "Simulación de Sonrisa con IA",
      description: "Explora una visualización orientativa en validación clínica",
      highlight: true
    },
    {
      icon: CheckCircle2,
      title: "Análisis detallado de tu caso",
      description: "Evaluación profunda de factores clínicos"
    },
    {
      icon: CheckCircle2,
      title: "Plan de tratamiento paso a paso",
      description: "Timeline completo con tiempos estimados"
    },
    {
      icon: CheckCircle2,
      title: "Estimación de costos reales",
      description: "Rango de precios según tu caso"
    },
    {
      icon: CheckCircle2,
      title: "Consulta prioritaria",
      description: "Acceso preferente al especialista"
    }
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-primary/40 bg-gradient-to-br from-primary/15 via-primary/5 to-background p-6 space-y-5 shadow-xl shadow-primary/10">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-40 h-40 bg-primary/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-primary/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2" />
      
      <div className="relative">
        {/* Header con branding */}
        <div className="flex flex-col items-center gap-3 mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/30">
            <Crown className="w-7 h-7 text-primary-foreground" />
          </div>
          <div className="text-center">
            <h4 className="text-xl font-bold text-foreground">Reporte Premium</h4>
            <p className="text-sm text-muted-foreground">Análisis completo de tu caso</p>
          </div>
        </div>

        {/* Premium Features Grid */}
        <div className="grid gap-3 mb-5">
          {premiumFeatures.map((feature, i) => (
            <div 
              key={i}
              className={cn(
                "flex items-start gap-3 p-3 rounded-xl transition-all",
                feature.highlight 
                  ? "bg-gradient-to-r from-primary/20 to-primary/10 border border-primary/30" 
                  : "bg-muted/30"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                feature.highlight ? "bg-primary text-primary-foreground" : "bg-muted"
              )}>
                <feature.icon className="w-4 h-4" />
              </div>
              <div>
                <p className={cn(
                  "text-sm font-semibold",
                  feature.highlight ? "text-primary" : "text-foreground"
                )}>
                  {feature.title}
                </p>
                <p className="text-xs text-muted-foreground">{feature.description}</p>
              </div>
              {feature.highlight && (
                <span className="ml-auto px-2 py-0.5 bg-primary/30 text-primary text-[10px] font-bold rounded-full">
                  NUEVO
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Guía Interactiva de Implantes */}
        <div className="mb-5 p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-primary/10 border border-blue-500/20">
          <div className="flex items-center gap-2 mb-3">
            <Book className="w-5 h-5 text-blue-400" />
            <span className="text-sm font-semibold text-foreground">Guía Completa sobre Implantes Dentales</span>
          </div>
          <div className="rounded-lg overflow-hidden border border-border bg-background">
            <iframe 
              src="https://gamma.app/embed/krnbk9hgyfr0ypj" 
              style={{ width: '100%', height: '350px' }}
              allow="fullscreen" 
              title="Guía sobre Implantes Dentales para Pacientes"
              className="border-0"
            />
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            📖 Desliza para explorar la guía completa
          </p>
        </div>

        <div className="mb-5 p-4 rounded-xl border border-primary/20 bg-primary/5">
          <div className="flex items-center gap-2 mb-2"><Wand2 className="w-5 h-5 text-primary" /><span className="text-sm font-semibold">Visualización estética experimental</span></div>
          <p className="text-xs text-muted-foreground">En validación. Requiere una fotografía clínica específica y revisión profesional, no una radiografía. No representa un resultado garantizado.</p>
        </div>

        {/* Urgency Counter */}
        <UrgencyCounter className="mb-4" />

        {/* Pricing */}
        <div className="text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <span className="text-sm text-muted-foreground line-through">$49.990</span>
            <span className="text-3xl font-bold text-foreground">$29.990</span>
            <span className="text-sm text-muted-foreground">CLP</span>
            <span className="px-2 py-0.5 bg-red-500/20 text-red-500 text-xs font-bold rounded-full">-40%</span>
          </div>
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            <CreditCard className="w-3 h-3" />
            Hasta 3 cuotas sin interés
          </p>
          
          {/* Payment Button */}
          <div className="flex justify-center">
            <span className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold opacity-50 cursor-not-allowed">
              <CreditCard className="w-5 h-5" />
              Próximamente - Pagar con Flow
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PremiumReportSection;