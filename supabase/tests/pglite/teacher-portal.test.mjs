import { freshDb, makeHelpers } from "./harness.mjs";
const db = await freshDb();
const { ok, as, q, result } = makeHelpers(db);
const T1="b0000000-0000-0000-0000-000000000001", T2="b0000000-0000-0000-0000-000000000002", ST="b0000000-0000-0000-0000-000000000003", AD="b0000000-0000-0000-0000-000000000004", CAT="aaaaaaaa-0000-0000-0000-0000000000c1";
await db.exec(`insert into auth.users (id,email,raw_user_meta_data) values ('${T1}','t1@x','{"full_name":"Teacher One"}'),('${T2}','t2@x','{"full_name":"Teacher Two"}'),('${ST}','s@x','{"full_name":"Stu Dent"}'),('${AD}','a@x','{"full_name":"Ad Min"}');
insert into public.user_roles (user_id, role) values ('${T1}','teacher'),('${T2}','teacher'),('${AD}','admin');
insert into public.categories (id,name,slug) values ('${CAT}','Cat','cat');`);
let C, S1, L1;
await as(ST, async()=>{ ok((await q(`select public.create_course_draft('Nope','${CAT}')`)).code==="42501","student cannot create course"); });
await as(T1, async()=>{
  const r=await q(`select public.create_course_draft('Intro to Web Dev!!','${CAT}') as id`); C=r.rows?.[0]?.id; ok(C,"teacher creates draft",r.msg??"");
  const c=(await q(`select slug,status,created_by from public.courses where id='${C}'`)).rows[0];
  ok(/^intro-to-web-dev-[0-9a-f]{6}$/.test(c.slug)&&c.status==="draft"&&c.created_by===T1,"slug/status/owner",JSON.stringify(c));
  ok(!(await q(`update public.courses set short_description='x', description='y' where id='${C}'`)).err,"teacher edits own course");
  ok((await q(`update public.courses set status='published' where id='${C}'`)).code==="42501","teacher cannot publish directly");
  ok((await q(`update public.courses set status='in_review' where id='${C}'`)).code==="42501","teacher cannot set in_review directly");
  ok((await q(`insert into public.courses (category_id,title,slug) values ('${CAT}','Sneaky','sneaky')`)).err,"teacher cannot insert courses directly");
  ok((await q(`insert into public.course_instructors (course_id,instructor_id) values ('${C}','${T2}')`)).err,"teacher cannot add co-instructors");
  S1=(await q(`insert into public.course_sections (course_id,title,sort_order,is_published) values ('${C}','Basics',1,true) returning id`)).rows?.[0]?.id; ok(S1,"teacher adds section");
  L1=(await q(`insert into public.lessons (section_id,title,lesson_type,video_provider,video_asset_id,status) values ('${S1}','Welcome','video','youtube','dQw4w9WgXcQ','published') returning id`)).rows?.[0]?.id; ok(L1,"teacher adds lesson");
  ok((await q(`select * from public.get_lesson_content('${L1}')`)).rows?.[0]?.video_asset_id==="dQw4w9WgXcQ","teacher reads lesson content for editing");
  ok(!(await q(`insert into public.lesson_resources (lesson_id,title,external_url) values ('${L1}','Docs','https://example.com')`)).err,"teacher adds resource");
  ok(!(await q(`insert into public.course_pricing (course_id,price_minor) values ('${C}',0)`)).err,"teacher sets price on draft");
  const rr=await q(`select public.course_readiness('${C}') as p`); const rd=rr.rows[0].p; ok(rd.length===4,"readiness lists missing items",JSON.stringify(rd));
  ok((await q(`select public.submit_course_for_review('${C}')`)).code==="P0001","submit blocked when not ready");
  await q(`update public.courses set short_description='A short description for the course here.', description='${"Long description ".repeat(5)}', outcomes=array['Build sites'], thumbnail_path='${C}/x.png' where id='${C}'`);
  ok((await q(`select public.course_readiness('${C}') as p`)).rows[0].p.length===0,"ready after filling in");
  const qr=await q(`insert into public.quizzes (course_id,lesson_id,title) values ('${C}','${L1}','Quiz A') returning id`); const qz=qr.rows?.[0]?.id; ok(qz,"teacher creates quiz on own lesson");
  ok(!(await q(`insert into public.quiz_questions (quiz_id,prompt,options_json,correct_answer_json) values ('${qz}','Q','[{"id":"a","text":"A"}]','["a"]')`)).err,"teacher adds question");
  ok(!(await q(`insert into public.assignments (course_id,lesson_id,title) values ('${C}','${L1}','Task A')`)).err,"teacher creates assignment");
  ok(!(await q(`select public.submit_course_for_review('${C}')`)).err,"teacher submits for review");
  ok((await q(`select status from public.courses where id='${C}'`)).rows[0].status==="in_review","status in_review");
  ok((await q(`select public.review_course('${C}',true,'')`)).code==="42501","teacher cannot approve own course");
});
await as(AD, async()=>{
  ok((await q("select * from public.notifications where type='course_review_requested'")).rows.length===1,"admin notified of review request");
  ok(!(await q(`select public.review_course('${C}',true,'Looks good')`)).err,"admin approves");
  const c=(await q(`select status,published_at from public.courses where id='${C}'`)).rows[0]; ok(c.status==="published"&&c.published_at,"course published with date");
});
await as(T1, async()=>{
  ok((await q("select * from public.notifications where type='course_approved'")).rows.length===1,"teacher notified of approval");
  ok((await q(`update public.course_pricing set price_minor=100 where course_id='${C}'`)).rows !== undefined && (await q(`select price_minor from public.course_pricing where course_id='${C}'`)).rows[0].price_minor==0,"teacher cannot change price of published course");
  const slug=await q(`update public.courses set slug='new-slug' where id='${C}'`); ok(slug.code==="P0001","slug locked after publish",slug.msg??"");
  ok(!(await q(`update public.lessons set title='Welcome!' where id='${L1}'`)).err,"teacher still edits published content");
});
await as(null, async()=>{
  ok((await q(`select slug from public.course_catalog`)).rows?.length===1,"published course visible in public catalogue");
});
// enrol student, then roster + live class
await db.exec(`insert into public.enrollments (student_id,course_id,source) values ('${ST}','${C}','free'); insert into public.lesson_progress (student_id,lesson_id,status,completed_at) values ('${ST}','${L1}','completed',now());`);
let LC;
await as(T2, async()=>{
  ok((await q(`update public.courses set title='Hijack' where id='${C}'`)).rows!==undefined && (await db.query(`select title from public.courses where id='${C}'`)).rows[0].title!=="Hijack","other teacher cannot edit course");
  ok((await q(`insert into public.course_sections (course_id,title) values ('${C}','x')`)).err,"other teacher cannot add sections");
  ok((await q(`select * from public.get_course_roster('${C}')`)).rows?.length===0,"other teacher sees no roster");
  ok((await q(`insert into public.live_classes (course_id,title,starts_at,ends_at,meeting_url) values ('${C}','Hack',now(),now()+interval '1 hour','https://x.y')`)).err,"other teacher cannot schedule class");
  ok((await q(`insert into public.quizzes (course_id,title) values ('${C}','Hack quiz')`)).err,"other teacher cannot add quizzes");
  ok((await q(`select * from public.lesson_resources`)).rows?.length===0,"other teacher cannot read resources");
});
await as(T1, async()=>{
  const r=(await q(`select * from public.get_course_roster('${C}')`)).rows; ok(r?.length===1&&r[0].full_name==="Stu Dent"&&r[0].progress_percent===100,"roster shows student progress",JSON.stringify(r));
  ok(!("email" in (r?.[0]??{})),"roster has no email");
  const s=(await q(`select * from public.get_teacher_stats()`)).rows[0]; ok(s.course_count===1&&s.student_count===1&&s.avg_completion===100,"teacher stats",JSON.stringify(s));
  const lc=await q(`insert into public.live_classes (course_id,title,starts_at,ends_at,meeting_url) values ('${C}','Kickoff',now()+interval '1 day',now()+interval '1 day 1 hour','https://meet.google.com/abc') returning id`); LC=lc.rows?.[0]?.id; ok(LC,"teacher schedules live class",lc.msg??"");
  ok((await q(`insert into public.live_classes (course_id,title,starts_at,ends_at,meeting_url) values ('${C}','Bad',now(),now()-interval '1 hour','https://x.y')`)).err,"end before start rejected");
  ok((await q(`insert into public.live_classes (course_id,title,starts_at,ends_at,meeting_url) values ('${C}','Bad',now(),now()+interval '1 hour','http://x.y')`)).err,"non-https link rejected");
  ok(!(await q(`update public.live_classes set status='cancelled' where id='${LC}'`)).err,"teacher cancels class");
  ok((await q(`insert into public.assignments (course_id,lesson_id,title) select '${C}', id, 'x' from public.lessons limit 0`)).rows!==undefined,"noop");
});
await as(ST, async()=>{
  ok((await q(`select title,meeting_url from public.live_classes`)).rows?.length===1,"enrolled student sees live class + link");
  const n=(await q(`select type from public.notifications order by created_at`)).rows.map(r=>r.type); ok(n.includes("live_class_scheduled")&&n.includes("live_class_cancelled"),"student notified of schedule + cancel",JSON.stringify(n));
  ok((await q(`select * from public.get_course_roster('${C}')`)).rows?.length===0,"student cannot read roster");
  ok((await q(`select public.course_readiness('${C}')`)).code==="42501","student cannot check readiness");
  ok((await q(`insert into public.live_classes (course_id,title,starts_at,ends_at,meeting_url) values ('${C}','S',now(),now()+interval '1 hour','https://x.y')`)).err,"student cannot schedule");
});
await as(null, async()=>{ ok((await q(`select * from public.live_classes`)).err,"anon cannot read live classes"); });
// cross-course lesson link rejected
await db.exec(`insert into public.courses (id,category_id,title,slug) values ('cccccccc-0000-0000-0000-00000000000f','${CAT}','Other','other'); insert into public.course_instructors values ('cccccccc-0000-0000-0000-00000000000f','${T1}');`);
await as(T1, async()=>{ const r=await q(`insert into public.assignments (course_id,lesson_id,title) values ('cccccccc-0000-0000-0000-00000000000f','${L1}','Cross')`); ok(r.code==="22023","assessment cannot point at another course's lesson",r.msg??""); });
const { pass, fail } = result();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
