// Learning paths, testimonials, wishlist, attendance, instructor directory.
import { freshDb, makeHelpers } from "./harness.mjs";
const db = await freshDb();
const { ok, as, q, result } = makeHelpers(db);
const S="f0000000-0000-0000-0000-00000000000a", O="f0000000-0000-0000-0000-00000000000b", T="f0000000-0000-0000-0000-00000000000c", AD="f0000000-0000-0000-0000-00000000000d", CAT="aaaaaaaa-0000-0000-0000-0000000000f1";
await db.exec(`insert into auth.users (id,email) values ('${S}','s@x'),('${O}','o@x'),('${T}','t@x'),('${AD}','a@x');
insert into public.user_roles (user_id, role) values ('${T}','teacher'),('${AD}','admin');
insert into public.categories (id,name,slug) values ('${CAT}','Cat','cat');`);
let C;
await as(T, async()=>{ C=(await q(`select public.create_course_draft('Path Course','${CAT}') as id`)).rows[0].id; });
await db.exec(`reset role; select set_config('request.jwt.claims','',false);
update public.courses set status='published', published_at=now() where id='${C}';
insert into public.enrollments (student_id,course_id,source) values ('${S}','${C}','free');
update public.profiles set headline='Trainer', bio='Ten years teaching' where id='${T}';`);

// Anonymous visitors
await db.exec(`set role anon; select set_config('request.jwt.claims','',false);`);
ok((await q(`select count(*)::int n from public.learning_paths`)).rows[0].n===8,"anon sees 8 published learning paths");
ok((await q(`select count(*)::int n from public.testimonials`)).rows[0].n===5,"anon sees published testimonials");
ok((await q(`insert into public.testimonials (name,quote) values ('Fake Person','A made up review here')`)).err,"anon cannot add testimonials");
ok((await q(`select * from public.wishlists`)).err,"anon cannot read wishlists");
ok((await q(`select * from public.live_class_attendance`)).err,"anon cannot read attendance");
const ins=(await q(`select * from public.get_public_instructors()`)).rows;
ok(ins.length===1 && ins[0].headline==='Trainer' && !('email' in ins[0]),"instructor directory lists teachers of published courses without email");
const pc=(await q(`select * from public.get_platform_counts()`)).rows[0]; ok(pc.courses===1 && pc.learners===1,"platform counts come from real rows",JSON.stringify(pc));
ok((await q(`select module_count, rating_count from public.course_catalog`)).rows[0].rating_count===0,"catalogue exposes module and rating counts");
ok((await q(`select public.join_live_class('00000000-0000-0000-0000-000000000000')`)).err,"anon cannot join classes");
await db.exec(`reset role;`);

// Students: wishlist and profile fields
await as(S, async()=>{
  ok(!(await q(`insert into public.wishlists (course_id) values ('${C}')`)).err,"student can wishlist a course");
  ok((await q(`insert into public.wishlists (user_id,course_id) values ('${O}','${C}')`)).err,"cannot add to someone else's wishlist");
  ok(!(await q(`update public.profiles set headline='Learner', expertise='{React}' where id='${S}'`)).err,"user edits own headline and expertise");
  ok((await q(`insert into public.learning_paths (slug,title) values ('x-path','X Path')`)).err,"student cannot create learning paths");
  ok((await q(`update public.testimonials set quote='changed quote text' returning id`)).rows.length===0,"student cannot edit testimonials");
});
await as(O, async()=>{ ok((await q(`select * from public.wishlists`)).rows.length===0,"other users cannot see a wishlist"); });

// Live classes: join + attendance
let L, LF;
await as(T, async()=>{
  L=(await q(`insert into public.live_classes (course_id,title,starts_at,ends_at,meeting_url) values ('${C}','Now class',now()-interval '5 minutes',now()+interval '1 hour','https://meet.google.com/abc-defg-hij') returning id`)).rows[0].id;
  LF=(await q(`insert into public.live_classes (course_id,title,starts_at,ends_at,meeting_url) values ('${C}','Later class',now()+interval '2 days',now()+interval '2 days 1 hour','https://zoom.us/j/1') returning id`)).rows[0].id;
});
await as(S, async()=>{
  ok((await q(`select public.join_live_class('${L}') as url`)).rows[0].url.startsWith("https://meet.google.com"),"enrolled student gets the link for an open class");
  await q(`select public.join_live_class('${L}')`);
  const a=(await q(`select join_count from public.live_class_attendance where live_class_id='${L}'`)).rows[0]; ok(a && a.join_count===2,"attendance recorded and counted");
  ok((await q(`select public.join_live_class('${LF}')`)).code==="22023","cannot join a class that hasn't opened yet");
  ok((await q(`insert into public.live_class_attendance (live_class_id,student_id) values ('${LF}','${S}')`)).err,"cannot write attendance directly");
});
await as(O, async()=>{ ok((await q(`select public.join_live_class('${L}')`)).code==="42501","non-enrolled user cannot join"); });
await as(T, async()=>{ ok((await q(`select count(*)::int n from public.live_class_attendance`)).rows[0].n===1,"instructor sees attendance for their class"); });
await as(T, async()=>{ ok((await q(`update public.live_classes set recording_url='https://youtu.be/x' where id='${L}' returning id`)).rows.length===1,"instructor can share a recording link"); });
await as(S, async()=>{
  ok((await q(`select recording_url from public.live_classes where id='${L}'`)).rows[0].recording_url==="https://youtu.be/x","enrolled student sees the recording link");
  ok((await q(`update public.live_classes set recording_url='https://evil.example' where id='${L}' returning id`)).rows?.length!==1,"student cannot change the recording link");
});
await as(T, async()=>{ ok((await q(`update public.live_classes set recording_url='http://insecure' where id='${L}'`)).err,"recording links must be https"); });
await db.exec(`set role anon;`);
const up=(await q(`select * from public.get_public_upcoming_classes(4)`)).rows; ok(up.length===2 && !('meeting_url' in up[0]),"public schedule hides meeting links");
await db.exec(`reset role;`);

// Admins manage content
await as(AD, async()=>{
  ok(!(await q(`insert into public.testimonials (name,quote,is_published) values ('Draft Person','Pending approval quote',false)`)).err,"admin adds testimonials");
  ok(!(await q(`update public.learning_paths set duration_label='6 months' where slug='full-stack-developer'`)).err,"admin edits learning paths");
  ok(!(await q(`insert into public.learning_path_courses (path_id,course_id) select id,'${C}' from public.learning_paths where slug='full-stack-developer'`)).err,"admin links courses to paths");
});
await db.exec(`set role anon;`);
ok((await q(`select count(*)::int n from public.testimonials`)).rows[0].n===5,"unpublished testimonials stay hidden");
ok((await q(`select count(*)::int n from public.learning_path_courses`)).rows[0].n===1,"path courses are public");
await db.exec(`reset role;`);
const { pass, fail } = result();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
