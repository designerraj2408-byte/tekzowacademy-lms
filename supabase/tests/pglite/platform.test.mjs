// Payments, coupons, refunds, certificates, ratings, discussions, support, settings.
import { freshDb, makeHelpers } from "./harness.mjs";
const db = await freshDb();
const { ok, as, q, result } = makeHelpers(db);
const S="f0000000-0000-0000-0000-00000000000a", O="f0000000-0000-0000-0000-00000000000b", T="f0000000-0000-0000-0000-00000000000c", AD="f0000000-0000-0000-0000-00000000000d", CAT="aaaaaaaa-0000-0000-0000-0000000000f1";
await db.exec(`insert into auth.users (id,email,raw_user_meta_data) values ('${S}','s@x','{"full_name":"Sam Student"}'),('${O}','o@x','{}'),('${T}','t@x','{}'),('${AD}','a@x','{}');
insert into public.user_roles (user_id, role) values ('${T}','teacher'),('${AD}','admin');
insert into public.categories (id,name,slug) values ('${CAT}','Cat','cat');`);
await db.exec(`update public.profiles set full_name='Sam Student' where id='${S}'`);
let C, L1, L2;
await as(T, async()=>{
  C=(await q(`select public.create_course_draft('Paid Course','${CAT}') as id`)).rows[0].id;
  const sec=(await q(`insert into public.course_sections (course_id,title,is_published) values ('${C}','S',true) returning id`)).rows[0].id;
  L1=(await q(`insert into public.lessons (section_id,title,lesson_type,status) values ('${sec}','A1','article','published') returning id`)).rows[0].id;
  L2=(await q(`insert into public.lessons (section_id,title,lesson_type,status) values ('${sec}','A2','article','published') returning id`)).rows[0].id;
});
await db.exec(`reset role; select set_config('request.jwt.claims','',false);
update public.courses set status='published' where id='${C}';
insert into public.course_pricing (course_id, price_minor, sale_price_minor, access_type, validity_days) values ('${C}', 100000, 80000, 'fixed_validity', 365);
insert into public.coupons (code, discount_type, discount_value, max_redemptions) values ('SAVE10','percent',10,5),('FREE100','percent',100,1);`);
const svc = async (sql) => { await db.exec("set role service_role; select set_config('request.jwt.claims','',false);"); try { return await q(sql); } finally { await db.exec("reset role;"); } };

// --- privilege boundaries
await as(S, async()=>{
  ok((await q(`select * from public.create_course_order('${S}','${C}',null)`)).code==="42501","students cannot call create_course_order directly");
  ok((await q(`select public.fulfill_order(gen_random_uuid(),'x',1,'x')`)).code==="42501","students cannot fulfil orders");
  ok((await q(`select * from public.coupons`)).rows?.length===0,"students cannot see coupons");
  ok((await q(`insert into public.orders (student_id,subtotal_minor,total_minor) values ('${S}',0,0)`)).err,"students cannot insert orders");
});
// --- quote + coupon
const q1=(await svc(`select * from public.quote_course('${S}','${C}','save10')`)).rows[0];
ok(q1 && Number(q1.subtotal_minor)===80000 && Number(q1.discount_minor)===8000 && Number(q1.total_minor)===72000,"sale price and 10% coupon applied",JSON.stringify(q1));
ok((await svc(`select * from public.quote_course('${S}','${C}','NOPE')`)).msg?.includes("not valid"),"unknown coupon rejected");
// --- order + payment
const ord=(await svc(`select * from public.create_course_order('${S}','${C}','SAVE10')`)).rows[0];
ok(ord && ord.status==="created" && Number(ord.total_minor)===72000,"order created",JSON.stringify(ord));
ok((await svc(`select public.fulfill_order('${ord.order_id}','pay_1',100,'card')`)).msg?.includes("does not match"),"wrong amount rejected");
ok((await svc(`select public.fulfill_order('${ord.order_id}','pay_1',72000,'card') as r`)).rows[0].r===true,"payment fulfils order");
ok((await svc(`select public.fulfill_order('${ord.order_id}','pay_1',72000,'card') as r`)).rows[0].r===false,"second fulfilment is a no-op");
const enr=(await q(`select * from public.enrollments where student_id='${S}' and course_id='${C}'`)).rows;
ok(enr.length===1 && enr[0].status==="active" && enr[0].source==="purchase" && enr[0].expires_at,"student enrolled with validity",JSON.stringify(enr));
ok(Number((await q(`select count(*) c from public.coupon_redemptions`)).rows[0].c)===1,"coupon redemption recorded");
ok((await svc(`select * from public.create_course_order('${S}','${C}',null)`)).msg?.includes("already enrolled"),"cannot buy twice");
await as(S, async()=>{
  ok((await q(`select * from public.orders`)).rows.length===1,"student sees own order");
  ok((await q(`select * from public.payments`)).rows.length===1,"student sees own payment");
});
await as(O, async()=>{ ok((await q(`select * from public.orders`)).rows.length===0,"others cannot see the order"); });
// free order with 100% coupon
const fo=(await svc(`select * from public.create_course_order('${O}','${C}','FREE100')`)).rows[0];
ok(fo && fo.status==="paid" && Number(fo.total_minor)===0,"100% coupon order is fulfilled immediately",JSON.stringify(fo));
ok((await svc(`select * from public.quote_course('${T}','${C}','FREE100')`)).msg?.includes("fully used"),"coupon redemption limit enforced");
// --- refund
ok((await svc(`select public.record_refund('${S}','${ord.order_id}',1000,'x',true,null)`)).code==="42501","non-admin cannot refund");
ok((await svc(`select public.record_refund('${AD}','${ord.order_id}',999999,'x',true,null)`)).msg?.includes("exceeds"),"over-refund rejected");
ok(!(await svc(`select public.record_refund('${AD}','${ord.order_id}',72000,'Requested',true,'rfnd_1')`)).err,"admin records full refund");
ok((await q(`select status from public.orders where id='${ord.order_id}'`)).rows[0].status==="refunded","order marked refunded");
ok((await q(`select status from public.enrollments where student_id='${S}' and course_id='${C}'`)).rows[0].status==="refunded","access revoked on refund");
// re-enrol S via grant for later tests
await db.exec(`insert into public.enrollments (student_id,course_id,source) values ('${S}','${C}','grant')`);

// --- certificates
await as(S, async()=>{
  ok((await q(`select public.claim_certificate('${C}')`)).code==="P0001","certificate needs all lessons completed");
  await q(`select public.set_lesson_completed('${L1}',true)`); await q(`select public.set_lesson_completed('${L2}',true)`);
  const r=await q(`select public.claim_certificate('${C}') as s`); ok(!r.err && /^TZA-/.test(r.rows[0].s),"certificate issued",r.msg??"");
  ok((await q(`select public.claim_certificate('${C}') as s`)).rows[0].s===r.rows[0].s,"claiming again returns same serial");
  globalThis.serial=r.rows[0].s;
});
await as(null, async()=>{
  const v=(await q(`select * from public.verify_certificate('${globalThis.serial.toLowerCase()}')`)).rows[0];
  ok(v && v.student_name==="Sam Student" && v.revoked===false,"anyone can verify a certificate",JSON.stringify(v));
  ok((await q(`select * from public.certificates`)).err,"anonymous cannot list certificates");
});
await as(O, async()=>{ ok((await q(`select * from public.certificates`)).rows.length===0,"others cannot read certificates"); });

// --- ratings
await as(S, async()=>{
  ok(!(await q(`insert into public.course_ratings (course_id,rating,body) values ('${C}',5,'Great')`)).err,"enrolled student rates course");
  ok((await q(`update public.course_ratings set is_hidden=true where course_id='${C}'`)).err,"student cannot hide reviews");
});
await as(T, async()=>{ ok((await q(`insert into public.course_ratings (course_id,rating) values ('${C}',1)`)).err,"non-enrolled cannot rate"); });
await as(null, async()=>{
  const s=(await q(`select * from public.get_course_rating_summary('${C}')`)).rows[0];
  ok(Number(s.average)===5 && s.total===1,"rating summary public",JSON.stringify(s));
  ok((await q(`select * from public.get_course_ratings('${C}',10)`)).rows[0].reviewer==="Sam","reviewer shown by first name only");
});
await as(AD, async()=>{ ok(!(await q(`update public.course_ratings set is_hidden=true where course_id='${C}'`)).err,"admin hides review"); });
await as(null, async()=>{ ok((await q(`select * from public.get_course_ratings('${C}',10)`)).rows.length===0,"hidden reviews not public"); });

// --- discussions
let Q;
await as(S, async()=>{
  Q=(await q(`insert into public.lesson_comments (lesson_id,body) values ('${L1}','How does this work?') returning id`)).rows?.[0]?.id; ok(!!Q,"enrolled student asks a question");
});
await as(T, async()=>{
  { const r=await q(`insert into public.lesson_comments (lesson_id,parent_id,body) values ('${L1}','${Q}','Like this.')`); ok(!r.err,"instructor replies",r.msg??""); }
  ok((await q(`select * from public.get_lesson_comments('${L1}')`)).rows.some(r=>r.is_instructor),"instructor reply flagged");
});
ok(Number((await q(`select count(*) c from public.notifications where type='discussion' and user_id='${T}'`)).rows[0].c)===1,"instructor notified of question");
ok(Number((await q(`select count(*) c from public.notifications where type='discussion' and user_id='${S}'`)).rows[0].c)===1,"student notified of reply");
await as(O, async()=>{
  ok((await q(`select * from public.lesson_comments`)).rows.length===2,"O (enrolled via free coupon) can read");
});
await db.exec(`update public.enrollments set status='revoked' where student_id='${O}'`);
await as(O, async()=>{
  ok((await q(`select * from public.lesson_comments`)).rows.length===0,"non-enrolled cannot read discussion");
  ok((await q(`insert into public.lesson_comments (lesson_id,body) values ('${L1}','hi')`)).err,"non-enrolled cannot post");
});

// --- support
let TK;
await as(S, async()=>{
  TK=(await q(`insert into public.support_tickets (subject,category) values ('Need help','course') returning id`)).rows[0].id;
  ok(!(await q(`insert into public.support_messages (ticket_id,body) values ('${TK}','Video not loading')`)).err,"student opens ticket");
});
ok(Number((await q(`select count(*) c from public.notifications where type='support' and user_id='${AD}'`)).rows[0].c)===1,"admins notified of new ticket");
await as(O, async()=>{
  ok((await q(`select * from public.support_tickets`)).rows.length===0,"others cannot see the ticket");
  ok((await q(`insert into public.support_messages (ticket_id,body) values ('${TK}','spam')`)).err,"others cannot post to the ticket");
});
await as(AD, async()=>{ ok(!(await q(`insert into public.support_messages (ticket_id,body) values ('${TK}','Try reloading')`)).err,"admin replies"); });
const tk=(await q(`select status from public.support_tickets where id='${TK}'`)).rows[0];
ok(tk.status==="answered","ticket marked answered");
ok((await q(`select is_staff from public.support_messages where ticket_id='${TK}' order by created_at`)).rows.map(r=>r.is_staff).join()==="false,true","staff flag set by the database");
await as(S, async()=>{ ok((await q(`insert into public.support_messages (ticket_id,body,is_staff) values ('${TK}','x',true)`)).err,"student cannot fake staff replies"); });

// --- settings + contact + metrics
await as(null, async()=>{ ok((await q(`select value from public.site_settings where key='contact'`)).rows.length===1,"public settings readable"); });
await as(S, async()=>{
  ok((await q(`select public.admin_set_setting('contact','{}')`)).code==="42501","students cannot change settings");
  ok((await q(`select * from public.contact_messages`)).rows.length===0,"students cannot read contact messages");
  ok((await q(`select * from public.admin_daily_metrics(30)`)).code==="42501","students cannot read metrics");
});
await as(AD, async()=>{
  ok(!(await q(`select public.admin_set_setting('policy_refund','"New policy"')`)).err,"admin updates a policy");
  const m=(await q(`select * from public.admin_daily_metrics(30)`)).rows; ok(m.length===30,"metrics cover 30 days",String(m.length));
});
// --- live reminders
await db.exec(`insert into public.enrollments (student_id,course_id,source) values ('${O}','${C}','grant');
insert into public.live_classes (course_id,instructor_id,title,starts_at,ends_at,meeting_url) values ('${C}','${T}','Kickoff',now()+interval '30 minutes',now()+interval '90 minutes','https://meet.example.com/x');`);
const rem=(await svc(`select * from public.send_live_class_reminders(60)`)).rows;
ok(rem.length===2,"reminders for each enrolled student",String(rem.length));
ok((await svc(`select * from public.send_live_class_reminders(60)`)).rows.length===0,"reminders sent only once");
await as(S, async()=>{ ok((await q(`select * from public.send_live_class_reminders(60)`)).code==="42501","students cannot trigger reminders"); });

const { pass, fail } = result();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
