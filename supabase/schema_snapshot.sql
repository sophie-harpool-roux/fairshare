


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE OR REPLACE FUNCTION "public"."add_group_creator_as_owner"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  insert into public.group_members(group_id, user_id, role) values (new.id, new.created_by, 'owner');
  return new;
end;
$$;


ALTER FUNCTION "public"."add_group_creator_as_owner"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_expense_group_member"("target_expense" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$ select exists (select 1 from public.expenses e join public.group_members gm on gm.group_id=e.group_id where e.id=target_expense and gm.user_id=auth.uid()); $$;


ALTER FUNCTION "public"."is_expense_group_member"("target_expense" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_group_member"("target_group" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$ select exists (select 1 from public.group_members gm where gm.group_id = target_group and gm.user_id = auth.uid()); $$;


ALTER FUNCTION "public"."is_group_member"("target_group" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."join_group_by_invite"("invite" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare target uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select id into target from public.groups where invite_code = invite;
  if target is null then raise exception 'Invalid invite code'; end if;
  insert into public.group_members(group_id, user_id, role) values (target, auth.uid(), 'member')
  on conflict (group_id, user_id) do nothing;
  return target;
end;
$$;


ALTER FUNCTION "public"."join_group_by_invite"("invite" "text") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."expense_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "expense_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "quantity" numeric(10,2) DEFAULT 1 NOT NULL,
    "amount_cents" bigint NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "tags" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "is_unclassified" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "expense_items_quantity_check" CHECK (("quantity" > (0)::numeric))
);


ALTER TABLE "public"."expense_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."expenses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "group_id" "uuid" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "expense_type" "text" DEFAULT 'other'::"text" NOT NULL,
    "currency" character(3) DEFAULT 'USD'::"bpchar" NOT NULL,
    "subtotal_cents" bigint DEFAULT 0 NOT NULL,
    "tax_cents" bigint DEFAULT 0 NOT NULL,
    "tip_cents" bigint DEFAULT 0 NOT NULL,
    "fees_cents" bigint DEFAULT 0 NOT NULL,
    "total_cents" bigint NOT NULL,
    "paid_by" "uuid",
    "status" "text" DEFAULT 'draft'::"text" NOT NULL,
    "receipt_path" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "expenses_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'finalized'::"text", 'settled'::"text"]))),
    CONSTRAINT "expenses_subtotal_cents_check" CHECK (("subtotal_cents" >= 0)),
    CONSTRAINT "expenses_title_check" CHECK ((("char_length"("title") >= 1) AND ("char_length"("title") <= 120))),
    CONSTRAINT "expenses_total_cents_check" CHECK (("total_cents" >= 0))
);


ALTER TABLE "public"."expenses" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."group_members" (
    "group_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "text" DEFAULT 'member'::"text" NOT NULL,
    "joined_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "group_members_role_check" CHECK (("role" = ANY (ARRAY['owner'::"text", 'admin'::"text", 'member'::"text"])))
);


ALTER TABLE "public"."group_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."groups" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "kind" "text" DEFAULT 'general'::"text" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "invite_code" "text" DEFAULT "encode"("extensions"."gen_random_bytes"(8), 'hex'::"text") NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "groups_kind_check" CHECK (("kind" = ANY (ARRAY['general'::"text", 'trip'::"text", 'event'::"text", 'household'::"text"]))),
    CONSTRAINT "groups_name_check" CHECK ((("char_length"("name") >= 1) AND ("char_length"("name") <= 80)))
);


ALTER TABLE "public"."groups" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."item_claims" (
    "item_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "share_weight" numeric(10,4) DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "item_claims_share_weight_check" CHECK (("share_weight" > (0)::numeric))
);


ALTER TABLE "public"."item_claims" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "display_name" "text" DEFAULT ''::"text" NOT NULL,
    "avatar_url" "text",
    "dietary_rules" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "dietary_preferences" "text"[] DEFAULT '{}'::"text"[] NOT NULL
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


COMMENT ON COLUMN "public"."profiles"."dietary_preferences" IS 'Optional dietary preferences used for receipt split suggestions. Not an allergy guarantee.';



CREATE TABLE IF NOT EXISTS "public"."settlements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "group_id" "uuid" NOT NULL,
    "from_user" "uuid" NOT NULL,
    "to_user" "uuid" NOT NULL,
    "amount_cents" bigint NOT NULL,
    "currency" character(3) DEFAULT 'USD'::"bpchar" NOT NULL,
    "note" "text",
    "paid_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "settlements_amount_cents_check" CHECK (("amount_cents" > 0)),
    CONSTRAINT "settlements_check" CHECK (("from_user" <> "to_user"))
);


ALTER TABLE "public"."settlements" OWNER TO "postgres";


ALTER TABLE ONLY "public"."expense_items"
    ADD CONSTRAINT "expense_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."expenses"
    ADD CONSTRAINT "expenses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."group_members"
    ADD CONSTRAINT "group_members_pkey" PRIMARY KEY ("group_id", "user_id");



ALTER TABLE ONLY "public"."groups"
    ADD CONSTRAINT "groups_invite_code_key" UNIQUE ("invite_code");



ALTER TABLE ONLY "public"."groups"
    ADD CONSTRAINT "groups_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."item_claims"
    ADD CONSTRAINT "item_claims_pkey" PRIMARY KEY ("item_id", "user_id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."settlements"
    ADD CONSTRAINT "settlements_pkey" PRIMARY KEY ("id");



CREATE INDEX "expense_items_expense_idx" ON "public"."expense_items" USING "btree" ("expense_id", "sort_order");



CREATE INDEX "expenses_group_created_idx" ON "public"."expenses" USING "btree" ("group_id", "created_at" DESC);



CREATE INDEX "settlements_group_idx" ON "public"."settlements" USING "btree" ("group_id", "created_at" DESC);



CREATE OR REPLACE TRIGGER "groups_add_creator_owner" AFTER INSERT ON "public"."groups" FOR EACH ROW EXECUTE FUNCTION "public"."add_group_creator_as_owner"();



ALTER TABLE ONLY "public"."expense_items"
    ADD CONSTRAINT "expense_items_expense_id_fkey" FOREIGN KEY ("expense_id") REFERENCES "public"."expenses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."expenses"
    ADD CONSTRAINT "expenses_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."expenses"
    ADD CONSTRAINT "expenses_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."expenses"
    ADD CONSTRAINT "expenses_paid_by_fkey" FOREIGN KEY ("paid_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."group_members"
    ADD CONSTRAINT "group_members_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."group_members"
    ADD CONSTRAINT "group_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."groups"
    ADD CONSTRAINT "groups_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."item_claims"
    ADD CONSTRAINT "item_claims_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."expense_items"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."item_claims"
    ADD CONSTRAINT "item_claims_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."settlements"
    ADD CONSTRAINT "settlements_from_user_fkey" FOREIGN KEY ("from_user") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."settlements"
    ADD CONSTRAINT "settlements_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."settlements"
    ADD CONSTRAINT "settlements_to_user_fkey" FOREIGN KEY ("to_user") REFERENCES "auth"."users"("id");



CREATE POLICY "Users can update own profile preferences" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "id")) WITH CHECK (("auth"."uid"() = "id"));



CREATE POLICY "authenticated users create groups" ON "public"."groups" FOR INSERT TO "authenticated" WITH CHECK (("created_by" = "auth"."uid"()));



CREATE POLICY "creators or admins delete expenses" ON "public"."expenses" FOR DELETE TO "authenticated" USING ((("created_by" = "auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM "public"."group_members" "gm"
  WHERE (("gm"."group_id" = "expenses"."group_id") AND ("gm"."user_id" = "auth"."uid"()) AND ("gm"."role" = ANY (ARRAY['owner'::"text", 'admin'::"text"])))))));



ALTER TABLE "public"."expense_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."expenses" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "group admins update groups" ON "public"."groups" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."group_members" "gm"
  WHERE (("gm"."group_id" = "groups"."id") AND ("gm"."user_id" = "auth"."uid"()) AND ("gm"."role" = ANY (ARRAY['owner'::"text", 'admin'::"text"])))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."group_members" "gm"
  WHERE (("gm"."group_id" = "groups"."id") AND ("gm"."user_id" = "auth"."uid"()) AND ("gm"."role" = ANY (ARRAY['owner'::"text", 'admin'::"text"]))))));



ALTER TABLE "public"."group_members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."groups" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."item_claims" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "members add expense items" ON "public"."expense_items" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_expense_group_member"("expense_id"));



CREATE POLICY "members create expenses" ON "public"."expenses" FOR INSERT TO "authenticated" WITH CHECK ((("created_by" = "auth"."uid"()) AND "public"."is_group_member"("group_id")));



CREATE POLICY "members create settlements" ON "public"."settlements" FOR INSERT TO "authenticated" WITH CHECK (("public"."is_group_member"("group_id") AND ("from_user" = "auth"."uid"())));



CREATE POLICY "members delete expense items" ON "public"."expense_items" FOR DELETE TO "authenticated" USING ("public"."is_expense_group_member"("expense_id"));



CREATE POLICY "members manage item claims" ON "public"."item_claims" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."expense_items" "i"
  WHERE (("i"."id" = "item_claims"."item_id") AND "public"."is_expense_group_member"("i"."expense_id"))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."expense_items" "i"
  WHERE (("i"."id" = "item_claims"."item_id") AND "public"."is_expense_group_member"("i"."expense_id")))));



CREATE POLICY "members read expense items" ON "public"."expense_items" FOR SELECT TO "authenticated" USING ("public"."is_expense_group_member"("expense_id"));



CREATE POLICY "members read expenses" ON "public"."expenses" FOR SELECT TO "authenticated" USING ("public"."is_group_member"("group_id"));



CREATE POLICY "members read groups" ON "public"."groups" FOR SELECT TO "authenticated" USING ("public"."is_group_member"("id"));



CREATE POLICY "members read item claims" ON "public"."item_claims" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."expense_items" "i"
  WHERE (("i"."id" = "item_claims"."item_id") AND "public"."is_expense_group_member"("i"."expense_id")))));



CREATE POLICY "members read memberships" ON "public"."group_members" FOR SELECT TO "authenticated" USING ("public"."is_group_member"("group_id"));



CREATE POLICY "members read settlements" ON "public"."settlements" FOR SELECT TO "authenticated" USING ("public"."is_group_member"("group_id"));



CREATE POLICY "members update expense items" ON "public"."expense_items" FOR UPDATE TO "authenticated" USING ("public"."is_expense_group_member"("expense_id")) WITH CHECK ("public"."is_expense_group_member"("expense_id"));



CREATE POLICY "members update expenses" ON "public"."expenses" FOR UPDATE TO "authenticated" USING ("public"."is_group_member"("group_id")) WITH CHECK ("public"."is_group_member"("group_id"));



CREATE POLICY "participants update settlements" ON "public"."settlements" FOR UPDATE TO "authenticated" USING (("public"."is_group_member"("group_id") AND (("from_user" = "auth"."uid"()) OR ("to_user" = "auth"."uid"())))) WITH CHECK ("public"."is_group_member"("group_id"));



ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles readable by authenticated users" ON "public"."profiles" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "public"."settlements" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "users create own profile" ON "public"."profiles" FOR INSERT TO "authenticated" WITH CHECK (("id" = "auth"."uid"()));



CREATE POLICY "users leave or admins manage memberships" ON "public"."group_members" FOR DELETE TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM "public"."group_members" "gm"
  WHERE (("gm"."group_id" = "group_members"."group_id") AND ("gm"."user_id" = "auth"."uid"()) AND ("gm"."role" = ANY (ARRAY['owner'::"text", 'admin'::"text"])))))));



CREATE POLICY "users update own profile" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("id" = "auth"."uid"())) WITH CHECK (("id" = "auth"."uid"()));



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "public"."add_group_creator_as_owner"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."is_expense_group_member"("target_expense" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_expense_group_member"("target_expense" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."is_group_member"("target_group" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_group_member"("target_group" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."join_group_by_invite"("invite" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."join_group_by_invite"("invite" "text") TO "authenticated";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."expense_items" TO "anon";
GRANT ALL ON TABLE "public"."expense_items" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."expense_items" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."expenses" TO "anon";
GRANT ALL ON TABLE "public"."expenses" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."expenses" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."group_members" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."group_members" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."group_members" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."groups" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."groups" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."groups" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."item_claims" TO "anon";
GRANT ALL ON TABLE "public"."item_claims" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."item_claims" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."profiles" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."profiles" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."profiles" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."settlements" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."settlements" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."settlements" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";







