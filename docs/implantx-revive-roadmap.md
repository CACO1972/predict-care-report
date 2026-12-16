# Evolución ImplantX / ReVive – propuesta de revisión
## Alcance de esta rama
- No se crea un segundo predictor ni se cambian los coeficientes del motor existente.
- What If: parte de respuestas categóricas originales, recalcula con el mismo motor, verifica coincidencia de la línea base y omite el cálculo si faltan antecedentes de localización. No modifica respuestas reales ni historia periodontal.
- Se retira la interfaz paralela de mejoras fijas y el PDF V3 deja de generar porcentajes o ahorros automáticamente.
- Alternativas como educación; no etiquetar candidaturas como aprobadas por IA.
- Preparación local de foto clínica y zona, sin envío al servidor ni generación de resultado. Futuro motor: conservar identidad, piel y dientes remanentes; nunca transformar radiografías en retratos.
- Se habilita acceso a la guía existente para premium; no se modifica el cobro.
## Bloqueos de lanzamiento
1. Revisar y validar clínicamente las estimaciones actuales, respuestas requeridas, definición de éxito, calibración y escenarios. Los escenarios no estiman causalidad. Referencia de factores modificables: Herrera et al., EFP S3, https://doi.org/10.1111/jcpe.13823.
2. Validar en staging el flujo completo, estados de pago, guías y PDFs/email reales, incluyendo todos los niveles, pantallas pequeñas y error de red; revisar los precios/afirmaciones que puedan estar en otras rutas y plantillas.
3. La integración de fotografía con IA externa queda pendiente de autorización explícita del proveedor y del tratamiento de datos, control de acceso en servidor, limitación de solicitudes, políticas de retención y validación con casos autorizados. Esta rama no modifica la función existente de generación en servidor ni añade llamadas a ella. El prototipo VITE_SMILE_LOCAL_PREVIEW_ENABLED es solamente local y no transmite fotografías.
4. Validación estética supervisada: imagen original pre, resultado real post, zona, diagnóstico confirmado, diente homólogo, nivel incisal, color de dientes remanentes, edad, tono de piel y labios. Anotar puntos anatómicos manualmente; desarrollar segmentación, máscara de edición, registro pre/post y prueba de igualdad fuera de máscara. No entrenar ni transmitir casos sin base de autorización y protocolo de desidentificación.
5. Red clínica: consentimiento separado de contacto, disponibilidad confirmada, credenciales de profesionales y agenda real. No presentar red como operativa si no existe.
6. Pruebas: `node scripts/test-what-if.mjs` (Node 22.13+). Repetir build TypeScript/Vite y pruebas de navegador con credenciales y ambiente de pruebas antes de fusionar.
