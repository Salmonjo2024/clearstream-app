CREATE TABLE public.shipment_workflow (
 shipment_id uuid PRIMARY KEY REFERENCES public.shipments(id) ON DELETE CASCADE,
 stage text NOT NULL DEFAULT 'new' CHECK (stage IN ('new','review','ready')),
 aju_number text,
 draft_document_id uuid REFERENCES public.shipment_documents(id),
 ai_status text NOT NULL DEFAULT 'unchecked' CHECK (ai_status IN ('unchecked','checking','matched','mismatch','error')),
 ai_result jsonb,
 checked_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.shipment_workflow TO authenticated;
GRANT ALL ON public.shipment_workflow TO service_role;
ALTER TABLE public.shipment_workflow ENABLE ROW LEVEL SECURITY;
CREATE POLICY "workflow readable by shipment members" ON public.shipment_workflow FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.shipments s WHERE s.id=shipment_id));
CREATE TRIGGER shipment_workflow_updated BEFORE UPDATE ON public.shipment_workflow FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TABLE public.ai_service_state (
 id text PRIMARY KEY,
 paused boolean NOT NULL DEFAULT false,
 reason text,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.ai_service_state TO service_role;
ALTER TABLE public.ai_service_state ENABLE ROW LEVEL SECURITY;
CREATE INDEX workflow_ai_status_idx ON public.shipment_workflow(ai_status);
INSERT INTO public.shipment_workflow(shipment_id,stage,aju_number) SELECT s.id,CASE WHEN EXISTS(SELECT 1 FROM public.pib_submissions p WHERE p.shipment_id=s.id) THEN 'review' ELSE 'new' END,(SELECT p.pib_number FROM public.pib_submissions p WHERE p.shipment_id=s.id ORDER BY p.version DESC LIMIT 1) FROM public.shipments s;