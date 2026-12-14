import { freshDb, makeHelpers } from "./harness.mjs";
const db = await freshDb();
const { ok, as, q, result } = makeHelpers(db);
const SA="c0000000-0000-0000-0000-000000000001", AD="c0000000-0000-0000-0000-000000000002", T1="c0000000-0000-0000-0000-000000000003", ST="c0000000-0000-0000-0000-000000000004", S2="c0000000-0000-0000-0000-000000000005", CAT="aaaaaaaa-0000-0000-0000-0000000000c9";
await db.exec(`insert into auth.users (id,email,raw_user_meta_data) values
 ('${SA}','owner@x','{"full_name":"Owner"}'),('${AD}','admin@x','{"full_name":"Ad Min"}'),
 ('${T1}','teach@x','{"full_name":"Tea Cher"}'),('${ST}','stu@x','{"full_name":"Stu Dent"}'),('${S2}','other@x','{"full_name":"Other Student"}');
insert into public.user_roles (user_id, role) values ('${SA}','super_admin'),('${AD}','admin'),('${T1}','teacher');
insert into public.categories (id,name,slug) values ('${CAT}','Cat','cat');`);
ok((await q("select count(*)::int n from public.audit_logs where action like 'role.%'")).rows[0].n===0,"sign-up default role not audited");

// Course built by teacher
let C,S1,L1;
await as(T1, async()=>{
  C=(await q(`select public.create_course_draft('Admin Test Course','${CAT}') as id`)).rows[0].id;
  S1=(await q(`insert into public.course_sections (course_id,title,sort_order,is_published) values ('${C}','S',1,true) returning id`)).rows[0].id;
  L1=(await q(`insert into public.lessons (section_id,title,lesson_type,video_provider,video_asset_id,status) values ('${S1}','L','video','youtube','abc','published') returning id`)).rows[0].id;
  await q(`insert into public.course_pricing (course_id,price_minor) values ('${C}',0)`);
});

// Non-admins are refused everything
for (const who of [ST, T1]) await as(who, async()=>{
  const n = who===ST?"student":"teacher";
  ok((await q(`select * from public.admin_list_users()`)).code==="42501",`${n} cannot list users`);
  ok((await q(`select public.admin_set_role('${who}','admin',true)`)).code==="42501",`${n} cannot grant self admin`);
  ok((await q(`select public.admin_grant_enrollment('${who}','${C}')`)).code==="42501",`${n} cannot grant enrolment`);
  ok((await q(`select public.admin_set_course_status('${C}','published')`)).code==="42501",`${n} cannot publish via admin fn`);
  ok((await q(`select * from public.admin_course_report()`)).code==="42501",`${n} cannot read reports`);
  ok((await q(`select * from public.admin_get_stats()`)).code==="42501",`${n} cannot read stats`);
  ok((await q(`select public.admin_send_announcement('Hello','x',null)`)).code==="42501",`${n} cannot announce`);
  ok((await q(`select * from public.audit_logs`)).rows?.length===0,`${n} sees no audit logs`);
  ok((await q(`insert into public.audit_logs (action,entity_type) values ('fake.action','user')`)).err,`${n} cannot write audit logs`);
});
await as(null, async()=>{
  ok((await q(`select * from public.admin_list_users()`)).err,"anon cannot list users");
  ok((await q(`select * from public.audit_logs`)).err,"anon cannot read audit logs");
});

await as(AD, async()=>{
  const r=await q(`select * from public.admin_list_users(_search => 'stu@')`);
  ok(r.rows?.length===1 && r.rows[0].email==="stu@x" && r.rows[0].roles==="{student}" || (Array.isArray(r.rows?.[0]?.roles) && r.rows[0].roles[0]==="student"),"admin searches users by name/email",JSON.stringify(r.rows??r.msg));
  ok(Number(r.rows?.[0]?.total_count)===1,"total count returned");
  ok((await q(`select * from public.admin_list_users(_role => 'teacher')`)).rows.length===1,"filter by role");
  ok((await q(`select * from public.admin_get_user('${ST}')`)).rows[0]?.email==="stu@x","admin reads user detail");
  // roles
  ok(!(await q(`select public.admin_set_role('${ST}','teacher',true)`)).err,"admin grants teacher");
  ok((await q(`select count(*)::int n from public.user_roles where user_id='${ST}' and role='teacher'`)).rows[0].n===1,"teacher role present");
  ok((await q(`select public.admin_set_role('${ST}','admin',true)`)).code==="42501","plain admin cannot grant admin");
  ok((await q(`select public.admin_set_role('${SA}','super_admin',false)`)).code==="42501","plain admin cannot revoke super admin");
  ok(!(await q(`select public.admin_set_role('${ST}','teacher',false)`)).err,"admin revokes teacher");
  // status
  ok((await q(`select public.admin_set_user_status('${AD}','deactivated')`)).code==="P0001","cannot deactivate self");
  ok((await q(`select public.admin_set_user_status('${SA}','deactivated')`)).code==="42501","admin cannot deactivate super admin");
  ok(!(await q(`select public.admin_set_user_status('${S2}','deactivated')`)).err,"admin deactivates student");
  // enrolments
  ok((await q(`select public.admin_grant_enrollment('${S2}','${C}')`)).code==="P0001","cannot enrol deactivated user");
  ok(!(await q(`select public.admin_set_user_status('${S2}','active')`)).err,"admin reactivates student");
  ok((await q(`select public.admin_grant_enrollment('${ST}','${C}', now() - interval '1 day')`)).code==="22023","expiry must be in future");
  const g=await q(`select public.admin_grant_enrollment('${ST}','${C}', now() + interval '30 days') as id`); const E=g.rows?.[0]?.id; ok(E,"admin grants enrolment",g.msg??"");
  ok((await q(`select public.admin_grant_enrollment('${ST}','${C}')`)).code==="P0001","no duplicate active enrolment");
  const e=(await q(`select source,granted_by from public.enrollments where id='${E}'`)).rows[0]; ok(e.source==="grant"&&e.granted_by===AD,"grant recorded with granter");
  ok((await q(`select public.admin_set_enrollment_status('${E}','refunded')`)).code==="22023","refund status reserved for payments");
  ok(!(await q(`select public.admin_set_enrollment_status('${E}','revoked')`)).err,"admin revokes enrolment");
  ok(!(await q(`select public.admin_set_enrollment_status('${E}','active')`)).err,"admin restores enrolment");
  // courses
  ok((await q(`select public.admin_set_course_status('${C}','published')`)).code==="P0001","publish blocked when not ready");
  await q(`update public.courses set short_description='A short description for the course here.', description='${"Long description ".repeat(5)}', outcomes=array['x'], thumbnail_path='${C}/x.png' where id='${C}'`);
  ok(!(await q(`select public.admin_set_course_status('${C}','published')`)).err,"admin publishes ready course");
  ok((await q(`select status from public.courses where id='${C}'`)).rows[0].status==="published","course published");
  ok((await q(`select public.admin_set_course_status('${C}','draft')`)).code==="P0001","published cannot jump to draft");
  ok(!(await q(`select public.admin_set_course_status('${C}','archived')`)).err,"admin archives");
  ok((await q(`select public.admin_grant_enrollment('${S2}','${C}')`)).code==="P0001","cannot enrol into archived course");
  ok(!(await q(`select public.admin_set_course_status('${C}','draft')`)).err,"admin restores archived to draft");
  ok(!(await q(`select public.admin_set_course_status('${C}','published')`)).err,"admin republishes");
  ok((await q(`select public.admin_set_course_instructor('${C}','${S2}',true)`)).code==="P0001","only teachers can be assigned");
  await q(`select public.admin_set_role('${S2}','teacher',true)`);
  ok(!(await q(`select public.admin_set_course_instructor('${C}','${S2}',true)`)).err,"admin assigns teacher");
  ok(!(await q(`select public.admin_set_course_instructor('${C}','${S2}',false)`)).err,"admin removes teacher");
  // categories via RLS
  ok(!(await q(`insert into public.categories (name,slug) values ('New Cat','new-cat')`)).err,"admin creates category");
  const dc=await q(`delete from public.categories where id='${CAT}'`); ok(dc.code==="23503"||dc.code==="23001","category in use cannot be deleted",JSON.stringify(dc.code??dc.rows)+" "+(dc.msg??""));
  // announcement
  const a=await q(`select public.admin_send_announcement('Welcome week','Hello all','student') as n`);
  ok(a.rows?.[0]?.n===5,"announcement to all active students",JSON.stringify(a.rows??a.msg));
  // reports
  await db.exec(`reset role; insert into public.lesson_progress (student_id,lesson_id,status,completed_at) values ('${ST}','${L1}','completed',now()); set role authenticated;`);
  const rep=(await q(`select * from public.admin_course_report()`)).rows?.find(r=>r.course_id===C);
  ok(rep && rep.active_enrollments===1 && rep.completions===1 && rep.avg_progress===100,"course report counts",JSON.stringify(rep));
  const st=(await q(`select * from public.admin_get_stats()`)).rows?.[0];
  ok(st && st.total_users===5 && st.published_courses===1 && st.active_enrollments===1 && st.completion_rate===100 && st.active_learners===1,"platform stats",JSON.stringify(st));
  const tr=(await q(`select * from public.admin_teacher_report()`)).rows; ok(tr?.some(r=>r.teacher_id===T1&&r.courses===1&&r.active_students===1),"teacher report",JSON.stringify(tr));
  // audit
  const acts=(await q(`select action from public.audit_logs order by created_at`)).rows.map(r=>r.action);
  for (const a of ["role.granted","role.revoked","user.status_changed","enrollment.created","enrollment.updated","course.status_changed","course.instructor_added","course.instructor_removed","category.created","announcement.sent","course.created","course.pricing_changed"]) ok(acts.includes(a),`audit has ${a}`);
  const actor=(await q(`select actor_id from public.audit_logs where action='user.status_changed' limit 1`)).rows[0].actor_id; ok(actor===AD,"audit records the actor");
  ok((await q(`update public.audit_logs set action='tampered'`)).err,"admin cannot edit audit logs");
  ok((await q(`delete from public.audit_logs`)).err,"admin cannot delete audit logs");
  ok((await q(`select public.audit_write('x.y','user',null,'{}')`)).code==="42501","audit_write not callable");
});
await as(ST, async()=>{
  ok((await q(`select * from public.notifications where type='enrollment_granted'`)).rows.length>=1,"student notified of grant");
  ok((await q(`select * from public.notifications where type='announcement'`)).rows.length===1,"student got announcement");
});
await as(SA, async()=>{
  ok(!(await q(`select public.admin_set_role('${AD}','admin',false)`)).err,"super admin revokes admin");
  ok(!(await q(`select public.admin_set_role('${AD}','admin',true)`)).err,"super admin grants admin");
  ok((await q(`select public.admin_set_role('${SA}','super_admin',false)`)).code==="P0001","super admin cannot remove own access");
});
const { pass, fail } = result();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
