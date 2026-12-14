// Cross-user isolation (spec 14): student A cannot see or change student B's
// data; nobody can escalate their own role; rate limits are server-only.
import { freshDb, makeHelpers } from "./harness.mjs";
const db = await freshDb();
const { ok, as, q, result } = makeHelpers(db);
const A="d0000000-0000-0000-0000-00000000000a", B="d0000000-0000-0000-0000-00000000000b", T="d0000000-0000-0000-0000-00000000000c", CAT="aaaaaaaa-0000-0000-0000-0000000000d1";
await db.exec(`insert into auth.users (id,email,raw_user_meta_data) values ('${A}','a@x','{"full_name":"Student A"}'),('${B}','b@x','{"full_name":"Student B"}'),('${T}','t@x','{"full_name":"Teacher"}');
insert into public.user_roles (user_id, role) values ('${T}','teacher');
insert into public.categories (id,name,slug) values ('${CAT}','Cat','cat');`);
let C, L, ASG, QZ;
await as(T, async()=>{
  C=(await q(`select public.create_course_draft('Isolation Course','${CAT}') as id`)).rows[0].id;
  const S=(await q(`insert into public.course_sections (course_id,title,is_published) values ('${C}','S',true) returning id`)).rows[0].id;
  L=(await q(`insert into public.lessons (section_id,title,lesson_type,video_provider,video_asset_id,status) values ('${S}','L','video','youtube','abc','published') returning id`)).rows[0].id;
  ASG=(await q(`insert into public.assignments (course_id,lesson_id,title,is_published) values ('${C}','${L}','Task',true) returning id`)).rows[0].id;
  QZ=(await q(`insert into public.quizzes (course_id,lesson_id,title,is_published) values ('${C}','${L}','Quiz',true) returning id`)).rows[0].id;
  await q(`insert into public.quiz_questions (quiz_id,prompt,options_json,correct_answer_json) values ('${QZ}','Q','[{"id":"a","text":"A"},{"id":"b","text":"B"}]','["a"]')`);
});
await db.exec(`select set_config('request.jwt.claims','',false); update public.courses set status='published' where id='${C}';
insert into public.enrollments (student_id,course_id,source) values ('${A}','${C}','free'),('${B}','${C}','free');`);

// Student A creates private data
await as(A, async()=>{
  ok(!(await q(`insert into public.lesson_progress (student_id,lesson_id,status) values ('${A}','${L}','in_progress')`)).err || !(await q(`insert into public.lesson_progress (lesson_id,status) values ('${L}','in_progress')`)).err,"A records progress");
  ok(!(await q(`insert into public.student_notes (lesson_id,note_body) values ('${L}','secret note')`)).err,"A writes a note");
  ok(!(await q(`insert into public.bookmarks (lesson_id) values ('${L}')`)).err,"A bookmarks");
  ok(!(await q(`insert into public.assignment_submissions (assignment_id,text_answer) values ('${ASG}','my answer')`)).err,"A submits");
  const at=await q(`select * from public.start_quiz_attempt('${QZ}')`); ok(!at.err,"A starts quiz",at.msg??"");
  ok(!JSON.stringify(at.rows??[]).includes('correct_answer'),"quiz start does not return answer keys");
  const qk=await q(`select correct_answer_json from public.quiz_questions`); ok(qk.err || qk.rows.length===0,"A cannot read answer keys",JSON.stringify(qk.rows));
});
await db.exec(`reset role; select set_config('request.jwt.claims','',false); select public.notify('${A}','test','Private to A',null,null);`);

// Student B sees none of it
await as(B, async()=>{
  for (const t of ["lesson_progress","student_notes","bookmarks","assignment_submissions","quiz_attempts","notifications"]) {
    const r=await q(`select * from public.${t} where ${t==="notifications"?"user_id":"student_id"}='${A}'`);
    ok(!r.err && r.rows.length===0 || r.err?.code==="42501",`B cannot read A's ${t}`,r.msg??JSON.stringify(r.rows?.length));
  }
  ok((await q(`select * from public.enrollments where student_id='${A}'`)).rows.length===0,"B cannot read A's enrolments");
  ok((await q(`select * from public.profiles where id='${A}'`)).rows.length===0,"B cannot read A's profile");
  ok((await q(`select * from public.user_roles where user_id='${A}'`)).rows.length===0,"B cannot read A's roles");
  await q(`update public.student_notes set note_body='hacked' where student_id='${A}'`);
  await q(`delete from public.bookmarks where student_id='${A}'`);
  await q(`update public.profiles set full_name='hacked' where id='${A}'`);
  // self-escalation
  ok((await q(`insert into public.user_roles (user_id,role) values ('${B}','admin')`)).err,"B cannot grant self admin");
  ok((await q(`update public.user_roles set role='admin' where user_id='${B}'`)).err || (await q(`select count(*)::int n from public.user_roles where user_id='${B}' and role='admin'`)).rows[0].n===0,"B cannot upgrade own role");
  ok((await q(`update public.profiles set status='active' where id='${B}'`)).err,"B cannot change own status column");
  ok((await q(`select public.admin_set_role('${B}','admin',true)`)).code==="42501","B cannot use admin functions");
  // rate limits are server-only
  ok((await q(`select * from public.rate_limits`)).err,"B cannot read rate limits");
  ok((await q(`select public.rate_limit_hit('k-12345678',5,60)`)).err,"B cannot call rate limiter");
  // private files
  const so=await q(`select * from storage.objects where bucket_id in ('assignment-submissions','course-resources')`); ok(so.err || so.rows.length===0,"B sees no private files");
});
const n=(await db.query(`select note_body from public.student_notes where student_id='${A}'`)).rows[0];
ok(n?.note_body==="secret note","A's note unchanged after B's attempts");
ok((await db.query(`select count(*)::int n from public.bookmarks where student_id='${A}'`)).rows[0].n===1,"A's bookmark survived");
ok((await db.query(`select full_name from public.profiles where id='${A}'`)).rows[0].full_name==="Student A","A's profile unchanged");

// Anonymous visitors
await as(null, async()=>{
  for (const t of ["profiles","enrollments","lesson_progress","assignment_submissions","quiz_attempts","notifications","audit_logs","rate_limits"]) {
    const r=await q(`select * from public.${t}`); ok(r.err || r.rows.length===0,`anon reads nothing from ${t}`);
  }
});

// Rate limiter behaviour (as the service role)
await db.exec("set role service_role;");
const hits=[]; for (let i=0;i<4;i++) hits.push((await db.query(`select public.rate_limit_hit('login:test-key',3,60) as ok`)).rows[0].ok);
ok(JSON.stringify(hits)==="[true,true,true,false]","limiter blocks after the limit",JSON.stringify(hits));
await db.exec("reset role; update public.rate_limits set window_start=now()-interval '2 minutes'; set role service_role;");
ok((await db.query(`select public.rate_limit_hit('login:test-key',3,60) as ok`)).rows[0].ok===true,"limiter resets after the window");
let bad; try { await db.query(`select public.rate_limit_hit('login:test-key',0,60)`); } catch (e) { bad=e.code; } ok(bad==="22023","limiter rejects invalid limits");
await db.exec("reset role;");

const { pass, fail } = result();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
