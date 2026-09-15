CREATE TYPE public.app_role AS ENUM ('customer','cs','pib','customs','operations','admin');
CREATE TYPE public.shipment_status AS ENUM ('draft','submitted','need_revision','document_complete','pib_preparation','pib_submitted','customs_processing','sppb_issued','do_released','pickup','delivered','closed');
CREATE TYPE public.customs_route AS ENUM ('pending','jalur_hijau','jalur_merah');
CREATE TYPE public.severity_level AS ENUM ('low','medium','high','critical');

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TABLE public.customers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, npwp text, address text, contact_email text, contact_phone text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated; GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL, full_name text NOT NULL DEFAULT '', job_title text, phone text, avatar_url text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated; GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role IN ('cs','pib','customs','operations','admin')) $$;
CREATE OR REPLACE FUNCTION public.current_customer_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT customer_id FROM public.profiles WHERE id=auth.uid() $$;

CREATE POLICY "users view own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "profiles visible to colleagues and staff" ON public.profiles FOR SELECT TO authenticated USING (id=auth.uid() OR customer_id=public.current_customer_id() OR public.is_staff(auth.uid()));
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id=auth.uid()) WITH CHECK (id=auth.uid());
CREATE POLICY "customers visible to members and staff" ON public.customers FOR SELECT TO authenticated USING (id=public.current_customer_id() OR public.is_staff(auth.uid()));
CREATE POLICY "admin manages customers" ON public.customers FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN INSERT INTO public.profiles(id,full_name) VALUES(NEW.id,COALESCE(NEW.raw_user_meta_data->>'full_name','')); INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'customer'); RETURN NEW; END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.shipments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_no text NOT NULL UNIQUE, lot_no text UNIQUE, customer_id uuid NOT NULL REFERENCES public.customers(id), created_by uuid REFERENCES public.profiles(id), status public.shipment_status NOT NULL DEFAULT 'draft', customs_route public.customs_route NOT NULL DEFAULT 'pending', transport_mode text NOT NULL DEFAULT 'Ocean', origin text NOT NULL, destination text NOT NULL, port_of_loading text, port_of_discharge text, eta date, vessel text, voyage text, container_no text, bl_awb_no text, hs_code text, goods_description text, customs_value numeric(16,2) NOT NULL DEFAULT 0, currency text NOT NULL DEFAULT 'USD', free_time_end date, assigned_cs uuid REFERENCES public.profiles(id), assigned_pib uuid REFERENCES public.profiles(id), progress smallint NOT NULL DEFAULT 10 CHECK(progress BETWEEN 0 AND 100), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shipments TO authenticated; GRANT ALL ON public.shipments TO service_role; ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shipment access" ON public.shipments FOR SELECT TO authenticated USING (customer_id=public.current_customer_id() OR public.is_staff(auth.uid()));
CREATE POLICY "customers create shipment" ON public.shipments FOR INSERT TO authenticated WITH CHECK ((customer_id=public.current_customer_id() AND created_by=auth.uid()) OR public.is_staff(auth.uid()));
CREATE POLICY "shipment update" ON public.shipments FOR UPDATE TO authenticated USING (customer_id=public.current_customer_id() OR public.is_staff(auth.uid())) WITH CHECK (customer_id=public.current_customer_id() OR public.is_staff(auth.uid()));
CREATE POLICY "admin delete shipment" ON public.shipments FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.shipment_documents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, document_type text NOT NULL, file_name text NOT NULL, storage_path text, status text NOT NULL DEFAULT 'pending', notes text, uploaded_by uuid REFERENCES public.profiles(id), uploaded_at timestamptz NOT NULL DEFAULT now(), verified_at timestamptz, verified_by uuid REFERENCES public.profiles(id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shipment_documents TO authenticated; GRANT ALL ON public.shipment_documents TO service_role; ALTER TABLE public.shipment_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "document access" ON public.shipment_documents FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "document create" ON public.shipment_documents FOR INSERT TO authenticated WITH CHECK (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "document update staff" ON public.shipment_documents FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "document delete" ON public.shipment_documents FOR DELETE TO authenticated USING (uploaded_by=auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.document_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, document_type text NOT NULL, message text NOT NULL, status text NOT NULL DEFAULT 'open', requested_by uuid REFERENCES public.profiles(id), resolved_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.document_requests TO authenticated; GRANT ALL ON public.document_requests TO service_role; ALTER TABLE public.document_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "document request access" ON public.document_requests FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "staff creates requests" ON public.document_requests FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "request resolution" ON public.document_requests FOR UPDATE TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid())))) WITH CHECK (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));

CREATE TABLE public.pib_submissions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, pib_number text, version int NOT NULL DEFAULT 1, customs_value numeric(16,2), hs_codes text[], status text NOT NULL DEFAULT 'draft', submitted_at timestamptz, submitted_by uuid REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pib_submissions TO authenticated; GRANT ALL ON public.pib_submissions TO service_role; ALTER TABLE public.pib_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pib access" ON public.pib_submissions FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "pib team manages" ON public.pib_submissions FOR ALL TO authenticated USING (public.has_role(auth.uid(),'pib') OR public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'pib') OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.customs_responses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, response_code text NOT NULL, route public.customs_route, message text, response_payload jsonb NOT NULL DEFAULT '{}'::jsonb, is_override boolean NOT NULL DEFAULT false, created_by uuid REFERENCES public.profiles(id), received_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customs_responses TO authenticated; GRANT ALL ON public.customs_responses TO service_role; ALTER TABLE public.customs_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "customs response access" ON public.customs_responses FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "customs simulation manages" ON public.customs_responses FOR ALL TO authenticated USING (public.has_role(auth.uid(),'customs') OR public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'customs') OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.payments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, payment_type text NOT NULL, amount numeric(16,2) NOT NULL DEFAULT 0, currency text NOT NULL DEFAULT 'IDR', status text NOT NULL DEFAULT 'pending', reference_no text, due_date date, paid_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated; GRANT ALL ON public.payments TO service_role; ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payment access" ON public.payments FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "staff manages payments" ON public.payments FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE public.exceptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, exception_type text NOT NULL, severity public.severity_level NOT NULL DEFAULT 'medium', title text NOT NULL, description text, status text NOT NULL DEFAULT 'open', assigned_to uuid REFERENCES public.profiles(id), due_at timestamptz, resolution_notes text, resolved_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exceptions TO authenticated; GRANT ALL ON public.exceptions TO service_role; ALTER TABLE public.exceptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "exception access" ON public.exceptions FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "staff manages exceptions" ON public.exceptions FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE public.delivery_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL UNIQUE REFERENCES public.shipments(id) ON DELETE CASCADE, do_number text, status text NOT NULL DEFAULT 'prerequisite_check', shipping_line text, release_date date, expiry_date date, pickup_location text, notes text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.delivery_orders TO authenticated; GRANT ALL ON public.delivery_orders TO service_role; ALTER TABLE public.delivery_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "delivery order access" ON public.delivery_orders FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "operations manages delivery orders" ON public.delivery_orders FOR ALL TO authenticated USING (public.has_role(auth.uid(),'operations') OR public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'operations') OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.truck_schedules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, delivery_order_id uuid REFERENCES public.delivery_orders(id) ON DELETE SET NULL, truck_plate text, driver_name text, driver_phone text, scheduled_at timestamptz, gate_in_at timestamptz, gate_out_at timestamptz, delivered_at timestamptz, status text NOT NULL DEFAULT 'scheduled', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.truck_schedules TO authenticated; GRANT ALL ON public.truck_schedules TO service_role; ALTER TABLE public.truck_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "truck access" ON public.truck_schedules FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "operations manages trucks" ON public.truck_schedules FOR ALL TO authenticated USING (public.has_role(auth.uid(),'operations') OR public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'operations') OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.shipment_timelines (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, checkpoint text NOT NULL, title text NOT NULL, description text, status text NOT NULL DEFAULT 'completed', occurred_at timestamptz NOT NULL DEFAULT now(), created_by uuid REFERENCES public.profiles(id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shipment_timelines TO authenticated; GRANT ALL ON public.shipment_timelines TO service_role; ALTER TABLE public.shipment_timelines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "timeline access" ON public.shipment_timelines FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "staff manages timeline" ON public.shipment_timelines FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE public.sla_monitoring (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, stage text NOT NULL, target_at timestamptz NOT NULL, completed_at timestamptz, status text NOT NULL DEFAULT 'on_track', breach_minutes int NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sla_monitoring TO authenticated; GRANT ALL ON public.sla_monitoring TO service_role; ALTER TABLE public.sla_monitoring ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sla access" ON public.sla_monitoring FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.shipments s WHERE s.id=shipment_id AND (s.customer_id=public.current_customer_id() OR public.is_staff(auth.uid()))));
CREATE POLICY "staff manages sla" ON public.sla_monitoring FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE public.notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE, title text NOT NULL, message text NOT NULL, notification_type text NOT NULL DEFAULT 'info', is_read boolean NOT NULL DEFAULT false, shipment_id uuid REFERENCES public.shipments(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated; GRANT ALL ON public.notifications TO service_role; ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE POLICY "update own notifications" ON public.notifications FOR UPDATE TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
CREATE POLICY "staff creates notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE public.audit_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL, shipment_id uuid REFERENCES public.shipments(id) ON DELETE SET NULL, action text NOT NULL, entity_type text NOT NULL, entity_id uuid, old_data jsonb, new_data jsonb, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.audit_logs TO authenticated; GRANT ALL ON public.audit_logs TO service_role; ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff views audit" ON public.audit_logs FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "authenticated creates audit" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid());

CREATE TRIGGER customers_updated BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER shipments_updated BEFORE UPDATE ON public.shipments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER pib_updated BEFORE UPDATE ON public.pib_submissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER payments_updated BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER exceptions_updated BEFORE UPDATE ON public.exceptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER do_updated BEFORE UPDATE ON public.delivery_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trucks_updated BEFORE UPDATE ON public.truck_schedules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER sla_updated BEFORE UPDATE ON public.sla_monitoring FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX shipments_customer_idx ON public.shipments(customer_id); CREATE INDEX shipments_status_idx ON public.shipments(status); CREATE INDEX shipments_eta_idx ON public.shipments(eta); CREATE INDEX docs_shipment_idx ON public.shipment_documents(shipment_id); CREATE INDEX timeline_shipment_idx ON public.shipment_timelines(shipment_id,occurred_at); CREATE INDEX exceptions_status_idx ON public.exceptions(status,severity);

INSERT INTO public.customers(id,name,npwp,address,contact_email,contact_phone) VALUES
('10000000-0000-0000-0000-000000000001','PT Nusantara Elektronik','01.234.567.8-091.000','Cikarang, Jawa Barat','import@nusantara-elektronik.co.id','+62 21 555 0188'),
('10000000-0000-0000-0000-000000000002','PT Sinar Medika Indonesia','02.345.678.9-092.000','Tangerang, Banten','logistics@sinarmedika.co.id','+62 21 555 0234'),
('10000000-0000-0000-0000-000000000003','PT Garuda Auto Parts','03.456.789.0-093.000','Karawang, Jawa Barat','supplychain@garudaauto.co.id','+62 267 555 910');

INSERT INTO public.shipments(id,shipment_no,lot_no,customer_id,status,customs_route,origin,destination,port_of_loading,port_of_discharge,eta,vessel,voyage,container_no,bl_awb_no,hs_code,goods_description,customs_value,free_time_end,progress,created_at) VALUES
('20000000-0000-0000-0000-000000000001','IC-2609-0842','LOT-2609-118','10000000-0000-0000-0000-000000000001','customs_processing','jalur_merah','Shenzhen, CN','Cikarang, ID','Yantian','Tanjung Priok',CURRENT_DATE+1,'EVER ORIENT','112W','EISU9284710','EGLV149600812345','8517.62','Network switching equipment',184500,CURRENT_DATE+5,62,now()-interval '5 days'),
('20000000-0000-0000-0000-000000000002','IC-2609-0839','LOT-2609-115','10000000-0000-0000-0000-000000000002','pib_submitted','pending','Hamburg, DE','Tangerang, ID','Hamburg','Tanjung Priok',CURRENT_DATE+3,'ONE TRUTH','084E','ONEU3912845','ONEYHAMG261772','9018.90','Medical diagnostic instruments',326750,CURRENT_DATE+8,48,now()-interval '4 days'),
('20000000-0000-0000-0000-000000000003','IC-2609-0831','LOT-2609-109','10000000-0000-0000-0000-000000000003','sppb_issued','jalur_hijau','Nagoya, JP','Karawang, ID','Nagoya','Tanjung Priok',CURRENT_DATE-1,'MOL TREASURE','067S','MOLU7729102','MOLJPN260981','8708.99','Automotive transmission parts',95800,CURRENT_DATE+2,79,now()-interval '8 days'),
('20000000-0000-0000-0000-000000000004','IC-2609-0827','LOT-2609-105','10000000-0000-0000-0000-000000000001','need_revision','pending','Busan, KR','Cikarang, ID','Busan','Tanjung Priok',CURRENT_DATE+6,'KMTC JAKARTA','2215S','KMTU6102834','KMTCBUS260055','8542.31','Electronic integrated circuits',212900,CURRENT_DATE+10,25,now()-interval '2 days'),
('20000000-0000-0000-0000-000000000005','IC-2609-0819','LOT-2609-097','10000000-0000-0000-0000-000000000002','do_released','jalur_hijau','Singapore, SG','Tangerang, ID','Singapore','Tanjung Priok',CURRENT_DATE-3,'WAN HAI 505','N128','WHLU5519038','WHLSG26091092','3004.90','Pharmaceutical products',74200,CURRENT_DATE,91,now()-interval '10 days'),
('20000000-0000-0000-0000-000000000006','IC-2609-0812','LOT-2609-091','10000000-0000-0000-0000-000000000003','document_complete','pending','Shanghai, CN','Karawang, ID','Shanghai','Tanjung Priok',CURRENT_DATE+4,'COSCO SHIPPING','091S','CSLU8201947','COSUSH260441','8409.91','Engine components',133600,CURRENT_DATE+9,34,now()-interval '3 days');

INSERT INTO public.shipment_documents(shipment_id,document_type,file_name,status) VALUES
('20000000-0000-0000-0000-000000000001','Commercial Invoice','INV-SZ-0901.pdf','verified'),('20000000-0000-0000-0000-000000000001','Packing List','PL-SZ-0901.pdf','verified'),('20000000-0000-0000-0000-000000000001','Bill of Lading','BL-EGLV149600812345.pdf','verified'),('20000000-0000-0000-0000-000000000004','Commercial Invoice','INV-BUS-142.pdf','needs_revision'),('20000000-0000-0000-0000-000000000004','Packing List','PL-BUS-142.pdf','verified');
INSERT INTO public.document_requests(shipment_id,document_type,message,status,created_at) VALUES ('20000000-0000-0000-0000-000000000004','COO / SKA','Mohon unggah Form AK asli dan revisi nomor invoice.','open',now()-interval '18 hours');
INSERT INTO public.pib_submissions(shipment_id,pib_number,customs_value,hs_codes,status,submitted_at) VALUES ('20000000-0000-0000-0000-000000000001','PIB-020900-26091182',184500,ARRAY['8517.62'],'accepted',now()-interval '30 hours'),('20000000-0000-0000-0000-000000000002','PIB-020900-26091179',326750,ARRAY['9018.90'],'submitted',now()-interval '8 hours');
INSERT INTO public.customs_responses(shipment_id,response_code,route,message,received_at) VALUES ('20000000-0000-0000-0000-000000000001','SPJM','jalur_merah','Pemeriksaan fisik 30%',now()-interval '22 hours'),('20000000-0000-0000-0000-000000000003','SPPB','jalur_hijau','Persetujuan pengeluaran barang diterbitkan',now()-interval '16 hours');
INSERT INTO public.payments(shipment_id,payment_type,amount,status,due_date) VALUES ('20000000-0000-0000-0000-000000000001','BM',428500000,'need_approval',CURRENT_DATE),('20000000-0000-0000-0000-000000000001','PPN',301750000,'pending',CURRENT_DATE),('20000000-0000-0000-0000-000000000003','BM',182000000,'paid',CURRENT_DATE-1),('20000000-0000-0000-0000-000000000005','PPh',68400000,'paid',CURRENT_DATE-2);
INSERT INTO public.exceptions(shipment_id,exception_type,severity,title,description,status,due_at,created_at) VALUES ('20000000-0000-0000-0000-000000000001','Inspection Pending','high','Jadwal pemeriksaan fisik belum dikonfirmasi','SPJM telah diterbitkan, menunggu jadwal pemeriksaan.','open',now()+interval '6 hours',now()-interval '12 hours'),('20000000-0000-0000-0000-000000000004','Document Discrepancy','medium','Nomor invoice tidak sesuai COO','Perlu revisi dokumen dari customer.','in_progress',now()+interval '20 hours',now()-interval '18 hours'),('20000000-0000-0000-0000-000000000005','Demurrage Risk','critical','Free time berakhir hari ini','Pickup harus selesai sebelum cut-off terminal.','open',now()+interval '4 hours',now()-interval '3 hours');
INSERT INTO public.delivery_orders(shipment_id,do_number,status,shipping_line,release_date,expiry_date,pickup_location) VALUES ('20000000-0000-0000-0000-000000000003','DO-MOL-2609981','released','MOL',CURRENT_DATE-1,CURRENT_DATE+2,'NPCT1 - Tanjung Priok'),('20000000-0000-0000-0000-000000000005','DO-WHL-2609122','released','Wan Hai',CURRENT_DATE-2,CURRENT_DATE+1,'JICT - Tanjung Priok');
INSERT INTO public.truck_schedules(shipment_id,delivery_order_id,truck_plate,driver_name,scheduled_at,status) SELECT d.shipment_id,d.id,'B 9281 UEV','Budi Santoso',now()+interval '3 hours','en_route' FROM public.delivery_orders d WHERE d.shipment_id='20000000-0000-0000-0000-000000000005';
INSERT INTO public.shipment_timelines(shipment_id,checkpoint,title,description,occurred_at) VALUES
('20000000-0000-0000-0000-000000000001','created','Shipment dibuat','Pre-arrival intake diterima',now()-interval '5 days'),('20000000-0000-0000-0000-000000000001','document_complete','Dokumen lengkap','Dokumen diverifikasi CS',now()-interval '3 days'),('20000000-0000-0000-0000-000000000001','pib_submitted','PIB disubmit','PIB dikirim ke CEISA',now()-interval '30 hours'),('20000000-0000-0000-0000-000000000001','customs_processing','SPJM diterbitkan','Masuk Jalur Merah',now()-interval '22 hours'),
('20000000-0000-0000-0000-000000000003','created','Shipment dibuat',NULL,now()-interval '8 days'),('20000000-0000-0000-0000-000000000003','pib_submitted','PIB disubmit',NULL,now()-interval '4 days'),('20000000-0000-0000-0000-000000000003','sppb_issued','SPPB diterbitkan','Jalur Hijau selesai',now()-interval '16 hours');
INSERT INTO public.sla_monitoring(shipment_id,stage,target_at,status,breach_minutes) VALUES ('20000000-0000-0000-0000-000000000001','Physical Inspection',now()+interval '6 hours','at_risk',0),('20000000-0000-0000-0000-000000000002','Customs Response',now()+interval '12 hours','on_track',0),('20000000-0000-0000-0000-000000000004','Document Completion',now()-interval '2 hours','breached',120),('20000000-0000-0000-0000-000000000005','Container Pickup',now()+interval '4 hours','at_risk',0);

ALTER PUBLICATION supabase_realtime ADD TABLE public.shipments, public.customs_responses, public.exceptions, public.notifications;