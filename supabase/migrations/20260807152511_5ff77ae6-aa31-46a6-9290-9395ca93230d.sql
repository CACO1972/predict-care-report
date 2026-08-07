-- Leads: no direct client inserts; submissions go through the validated submit-lead edge function (service role)
DROP POLICY IF EXISTS "Allow public lead submissions" ON public.leads;
REVOKE INSERT, SELECT, UPDATE, DELETE ON public.leads FROM anon;
REVOKE INSERT, SELECT, UPDATE, DELETE ON public.leads FROM authenticated;
GRANT ALL ON public.leads TO service_role;

-- Patient assessments: no unrestricted public inserts; save-assessment edge function (service role) handles writes
DROP POLICY IF EXISTS "Anyone can submit assessments" ON public.patient_assessments;
REVOKE INSERT, SELECT, UPDATE, DELETE ON public.patient_assessments FROM anon;
REVOKE INSERT, SELECT, UPDATE, DELETE ON public.patient_assessments FROM authenticated;
GRANT ALL ON public.patient_assessments TO service_role;