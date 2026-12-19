SET local check_function_bodies = off;

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON SEQUENCES FROM "anon";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON SEQUENCES FROM "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON SEQUENCES FROM "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON FUNCTIONS FROM "anon";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON FUNCTIONS FROM "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON FUNCTIONS FROM "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON TABLES FROM "anon";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON TABLES FROM "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON TABLES FROM "service_role";

CREATE TABLE "public"."expense_items" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "expense_id"      uuid                     NOT NULL,
  "name"            text                     NOT NULL,
  "quantity"        numeric(10,2)            NOT NULL DEFAULT 1,
  "amount_cents"    bigint                   NOT NULL,
  "sort_order"      integer                  NOT NULL DEFAULT 0,
  "tags"            text[]                   NOT NULL DEFAULT '{}'::text[],
  "is_unclassified" boolean                  NOT NULL DEFAULT false,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "expense_items_pkey" PRIMARY KEY (id),
  CONSTRAINT "expense_items_quantity_check" CHECK ((quantity > (0)::numeric))
);

ALTER TABLE "public"."expense_items"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."expenses" (
  "id"             uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "group_id"       uuid                     NOT NULL,
  "created_by"     uuid                     NOT NULL,
  "title"          text                     NOT NULL,
  "expense_type"   text                     NOT NULL DEFAULT 'other'::text,
  "currency"       character(3)             NOT NULL DEFAULT 'USD'::bpchar,
  "subtotal_cents" bigint                   NOT NULL DEFAULT 0,
  "tax_cents"      bigint                   NOT NULL DEFAULT 0,
  "tip_cents"      bigint                   NOT NULL DEFAULT 0,
  "fees_cents"     bigint                   NOT NULL DEFAULT 0,
  "total_cents"    bigint                   NOT NULL,
  "paid_by"        uuid,
  "status"         text                     NOT NULL DEFAULT 'draft'::text,
  "receipt_path"   text,
  "created_at"     timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"     timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "expenses_pkey" PRIMARY KEY (id),
  CONSTRAINT "expenses_status_check" CHECK ((status = ANY (ARRAY['draft'::text, 'finalized'::text, 'settled'::text]))),
  CONSTRAINT "expenses_subtotal_cents_check" CHECK ((subtotal_cents >= 0)),
  CONSTRAINT "expenses_title_check" CHECK (((char_length(title) >= 1) AND (char_length(title) <= 120))),
  CONSTRAINT "expenses_total_cents_check" CHECK ((total_cents >= 0))
);

ALTER TABLE "public"."expenses"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."group_members" (
  "group_id"  uuid                     NOT NULL,
  "user_id"   uuid                     NOT NULL,
  "role"      text                     NOT NULL DEFAULT 'member'::text,
  "joined_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "group_members_pkey" PRIMARY KEY (group_id, user_id),
  CONSTRAINT "group_members_role_check" CHECK ((role = ANY (ARRAY['owner'::text, 'admin'::text, 'member'::text])))
);

ALTER TABLE "public"."group_members"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."groups" (
  "id"          uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "name"        text                     NOT NULL,
  "kind"        text                     NOT NULL DEFAULT 'general'::text,
  "created_by"  uuid                     NOT NULL,
  "invite_code" text                     NOT NULL DEFAULT encode(extensions.gen_random_bytes(8), 'hex'::text),
  "created_at"  timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "groups_invite_code_key" UNIQUE (invite_code),
  CONSTRAINT "groups_kind_check" CHECK ((kind = ANY (ARRAY['general'::text, 'trip'::text, 'event'::text, 'household'::text]))),
  CONSTRAINT "groups_name_check" CHECK (((char_length(name) >= 1) AND (char_length(name) <= 80))),
  CONSTRAINT "groups_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."groups"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."item_claims" (
  "item_id"      uuid                     NOT NULL,
  "user_id"      uuid                     NOT NULL,
  "share_weight" numeric(10,4)            NOT NULL DEFAULT 1,
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "item_claims_pkey" PRIMARY KEY (item_id, user_id),
  CONSTRAINT "item_claims_share_weight_check" CHECK ((share_weight > (0)::numeric))
);

ALTER TABLE "public"."item_claims"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."profiles" (
  "id"                  uuid                     NOT NULL,
  "display_name"        text                     NOT NULL DEFAULT ''::text,
  "avatar_url"          text,
  "dietary_rules"       text[]                   NOT NULL DEFAULT '{}'::text[],
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "dietary_preferences" text[]                   NOT NULL DEFAULT '{}'::text[],
  CONSTRAINT "profiles_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."profiles"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."settlements" (
  "id"           uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "group_id"     uuid                     NOT NULL,
  "from_user"    uuid                     NOT NULL,
  "to_user"      uuid                     NOT NULL,
  "amount_cents" bigint                   NOT NULL,
  "currency"     character(3)             NOT NULL DEFAULT 'USD'::bpchar,
  "note"         text,
  "paid_at"      timestamp with time zone,
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "settlements_amount_cents_check" CHECK ((amount_cents > 0)),
  CONSTRAINT "settlements_check" CHECK ((from_user <> to_user)),
  CONSTRAINT "settlements_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."settlements"
  ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.add_group_creator_as_owner()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
begin
  insert into public.group_members(group_id, user_id, role) values (new.id, new.created_by, 'owner');
  return new;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."add_group_creator_as_owner"() FROM PUBLIC, "anon", "authenticated", "service_role";

CREATE OR REPLACE FUNCTION public.is_expense_group_member (
  target_expense uuid
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$ select exists (select 1 from public.expenses e join public.group_members gm on gm.group_id=e.group_id where e.id=target_expense and gm.user_id=auth.uid()); $function$;

REVOKE ALL ON FUNCTION "public"."is_expense_group_member"(uuid) FROM PUBLIC, "anon", "service_role";

CREATE OR REPLACE FUNCTION public.is_group_member (
  target_group uuid
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$ select exists (select 1 from public.group_members gm where gm.group_id = target_group and gm.user_id = auth.uid()); $function$;

REVOKE ALL ON FUNCTION "public"."is_group_member"(uuid) FROM PUBLIC, "anon", "service_role";

CREATE OR REPLACE FUNCTION public.join_group_by_invite (
  invite text
)
  RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare target uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select id into target from public.groups where invite_code = invite;
  if target is null then raise exception 'Invalid invite code'; end if;
  insert into public.group_members(group_id, user_id, role) values (target, auth.uid(), 'member')
  on conflict (group_id, user_id) do nothing;
  return target;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."join_group_by_invite"(text) FROM PUBLIC, "anon", "service_role";

ALTER TABLE "public"."expenses"
  ADD CONSTRAINT "expenses_created_by_fkey" FOREIGN KEY (created_by) REFERENCES auth.users(id);

ALTER TABLE "public"."expenses"
  ADD CONSTRAINT "expenses_paid_by_fkey" FOREIGN KEY (paid_by) REFERENCES auth.users(id);

ALTER TABLE "public"."expense_items"
  ADD CONSTRAINT "expense_items_expense_id_fkey" FOREIGN KEY (expense_id) REFERENCES public.expenses(id) ON DELETE CASCADE;

ALTER TABLE "public"."group_members"
  ADD CONSTRAINT "group_members_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."groups"
  ADD CONSTRAINT "groups_created_by_fkey" FOREIGN KEY (created_by) REFERENCES auth.users(id);

ALTER TABLE "public"."expenses"
  ADD CONSTRAINT "expenses_group_id_fkey" FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;

ALTER TABLE "public"."group_members"
  ADD CONSTRAINT "group_members_group_id_fkey" FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;

ALTER TABLE "public"."item_claims"
  ADD CONSTRAINT "item_claims_item_id_fkey" FOREIGN KEY (item_id) REFERENCES public.expense_items(id) ON DELETE CASCADE;

ALTER TABLE "public"."item_claims"
  ADD CONSTRAINT "item_claims_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."settlements"
  ADD CONSTRAINT "settlements_from_user_fkey" FOREIGN KEY (from_user) REFERENCES auth.users(id);

ALTER TABLE "public"."settlements"
  ADD CONSTRAINT "settlements_group_id_fkey" FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;

ALTER TABLE "public"."settlements"
  ADD CONSTRAINT "settlements_to_user_fkey" FOREIGN KEY (to_user) REFERENCES auth.users(id);

CREATE INDEX expense_items_expense_idx ON public.expense_items USING btree (expense_id, sort_order);

CREATE INDEX expenses_group_created_idx ON public.expenses USING btree (group_id, created_at DESC);

CREATE INDEX settlements_group_idx ON public.settlements USING btree (group_id, created_at DESC);

CREATE TRIGGER groups_add_creator_owner
  AFTER INSERT ON public.groups
  FOR EACH ROW
  EXECUTE FUNCTION public.add_group_creator_as_owner();

CREATE POLICY "members add expense items" ON "public"."expense_items"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (public.is_expense_group_member(expense_id));

CREATE POLICY "members delete expense items" ON "public"."expense_items"
  FOR DELETE
  TO "authenticated"
  USING (public.is_expense_group_member(expense_id));

CREATE POLICY "members read expense items" ON "public"."expense_items"
  FOR SELECT
  TO "authenticated"
  USING (public.is_expense_group_member(expense_id));

CREATE POLICY "members update expense items" ON "public"."expense_items"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_expense_group_member(expense_id))
  WITH CHECK (public.is_expense_group_member(expense_id));

CREATE POLICY "creators or admins delete expenses" ON "public"."expenses"
  FOR DELETE
  TO "authenticated"
  USING (((created_by = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.group_members gm
  WHERE ((gm.group_id = expenses.group_id) AND (gm.user_id = auth.uid()) AND (gm.role = ANY (ARRAY['owner'::text, 'admin'::text])))))));

CREATE POLICY "members create expenses" ON "public"."expenses"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((created_by = auth.uid()) AND public.is_group_member(group_id)));

CREATE POLICY "members read expenses" ON "public"."expenses"
  FOR SELECT
  TO "authenticated"
  USING (public.is_group_member(group_id));

CREATE POLICY "members update expenses" ON "public"."expenses"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_group_member(group_id))
  WITH CHECK (public.is_group_member(group_id));

CREATE POLICY "members read memberships" ON "public"."group_members"
  FOR SELECT
  TO "authenticated"
  USING (public.is_group_member(group_id));

CREATE POLICY "users leave or admins manage memberships" ON "public"."group_members"
  FOR DELETE
  TO "authenticated"
  USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.group_members gm
  WHERE ((gm.group_id = group_members.group_id) AND (gm.user_id = auth.uid()) AND (gm.role = ANY (ARRAY['owner'::text, 'admin'::text])))))));

CREATE POLICY "authenticated users create groups" ON "public"."groups"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((created_by = auth.uid()));

CREATE POLICY "group admins update groups" ON "public"."groups"
  FOR UPDATE
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.group_members gm
  WHERE ((gm.group_id = groups.id) AND (gm.user_id = auth.uid()) AND (gm.role = ANY (ARRAY['owner'::text, 'admin'::text]))))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.group_members gm
  WHERE ((gm.group_id = groups.id) AND (gm.user_id = auth.uid()) AND (gm.role = ANY (ARRAY['owner'::text, 'admin'::text]))))));

CREATE POLICY "members read groups" ON "public"."groups"
  FOR SELECT
  TO "authenticated"
  USING (public.is_group_member(id));

CREATE POLICY "members manage item claims" ON "public"."item_claims"
  FOR ALL
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.expense_items i
  WHERE ((i.id = item_claims.item_id) AND public.is_expense_group_member(i.expense_id)))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.expense_items i
  WHERE ((i.id = item_claims.item_id) AND public.is_expense_group_member(i.expense_id)))));

CREATE POLICY "members read item claims" ON "public"."item_claims"
  FOR SELECT
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.expense_items i
  WHERE ((i.id = item_claims.item_id) AND public.is_expense_group_member(i.expense_id)))));

CREATE POLICY "Users can update own profile preferences" ON "public"."profiles"
  FOR UPDATE
  TO "authenticated"
  USING ((auth.uid() = id))
  WITH CHECK ((auth.uid() = id));

CREATE POLICY "profiles readable by authenticated users" ON "public"."profiles"
  FOR SELECT
  TO "authenticated"
  USING (true);

CREATE POLICY "users create own profile" ON "public"."profiles"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((id = auth.uid()));

CREATE POLICY "users update own profile" ON "public"."profiles"
  FOR UPDATE
  TO "authenticated"
  USING ((id = auth.uid()))
  WITH CHECK ((id = auth.uid()));

CREATE POLICY "members create settlements" ON "public"."settlements"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_group_member(group_id) AND (from_user = auth.uid())));

CREATE POLICY "members read settlements" ON "public"."settlements"
  FOR SELECT
  TO "authenticated"
  USING (public.is_group_member(group_id));

CREATE POLICY "participants update settlements" ON "public"."settlements"
  FOR UPDATE
  TO "authenticated"
  USING ((public.is_group_member(group_id) AND ((from_user = auth.uid()) OR (to_user = auth.uid()))))
  WITH CHECK (public.is_group_member(group_id));

COMMENT ON COLUMN "public"."profiles"."dietary_preferences" IS 'Optional dietary preferences used for receipt split suggestions. Not an allergy guarantee.';

REVOKE ALL ON FUNCTION "public"."add_group_creator_as_owner"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."add_group_creator_as_owner"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_expense_group_member"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."is_expense_group_member"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_expense_group_member"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_group_member"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."is_group_member"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_group_member"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."join_group_by_invite"(text) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."join_group_by_invite"(text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."join_group_by_invite"(text) TO "postgres";

REVOKE ALL ON TABLE "public"."expense_items" FROM "anon";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."expense_items" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."expense_items" TO "authenticated";

REVOKE ALL ON TABLE "public"."expense_items" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."expense_items" TO "postgres";

REVOKE ALL ON TABLE "public"."expense_items" FROM "service_role";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."expense_items" TO "service_role";

REVOKE ALL ON TABLE "public"."expenses" FROM "anon";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."expenses" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."expenses" TO "authenticated";

REVOKE ALL ON TABLE "public"."expenses" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."expenses" TO "postgres";

REVOKE ALL ON TABLE "public"."expenses" FROM "service_role";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."expenses" TO "service_role";

REVOKE ALL ON TABLE "public"."group_members" FROM "anon";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."group_members" TO "anon";

REVOKE ALL ON TABLE "public"."group_members" FROM "authenticated";

GRANT INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE ON TABLE "public"."group_members" TO "authenticated";

REVOKE ALL ON TABLE "public"."group_members" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."group_members" TO "postgres";

REVOKE ALL ON TABLE "public"."group_members" FROM "service_role";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."group_members" TO "service_role";

REVOKE ALL ON TABLE "public"."groups" FROM "anon";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."groups" TO "anon";

REVOKE ALL ON TABLE "public"."groups" FROM "authenticated";

GRANT INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE ON TABLE "public"."groups" TO "authenticated";

REVOKE ALL ON TABLE "public"."groups" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."groups" TO "postgres";

REVOKE ALL ON TABLE "public"."groups" FROM "service_role";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."groups" TO "service_role";

REVOKE ALL ON TABLE "public"."item_claims" FROM "anon";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."item_claims" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."item_claims" TO "authenticated";

REVOKE ALL ON TABLE "public"."item_claims" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."item_claims" TO "postgres";

REVOKE ALL ON TABLE "public"."item_claims" FROM "service_role";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."item_claims" TO "service_role";

REVOKE ALL ON TABLE "public"."profiles" FROM "anon";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."profiles" TO "anon";

REVOKE ALL ON TABLE "public"."profiles" FROM "authenticated";

GRANT INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "authenticated";

REVOKE ALL ON TABLE "public"."profiles" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "postgres";

REVOKE ALL ON TABLE "public"."profiles" FROM "service_role";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."profiles" TO "service_role";

REVOKE ALL ON TABLE "public"."settlements" FROM "anon";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."settlements" TO "anon";

REVOKE ALL ON TABLE "public"."settlements" FROM "authenticated";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."settlements" TO "authenticated";

REVOKE ALL ON TABLE "public"."settlements" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."settlements" TO "postgres";

REVOKE ALL ON TABLE "public"."settlements" FROM "service_role";

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLE "public"."settlements" TO "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLES TO "anon";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLES TO "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLES TO "service_role";

