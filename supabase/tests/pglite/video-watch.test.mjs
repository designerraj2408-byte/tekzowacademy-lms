// Video lessons complete only after 90% real watch time; no skipping ahead.
import { freshDb, makeHelpers } from "./harness.mjs";
const db = await freshDb();
const { ok, as, q, result } = makeHelpers(db);
const S="e0000000-0000-0000-0000-00000000000a", O="e0000000-0000-0000-0000-00000000000b", T="e0000000-0000-0000-0000-00000000000c", CAT="aaaaaaaa-0000-0000-0000-0000000000e1";
await db.exec(`insert into auth.users (id,email) values ('${S}','s@x'),('${O}','o@x'),('${T}','t@x');
insert into public.user_roles (user_id, role) values ('${T}','teacher');
insert into public.categories (id,name,slug) values ('${CAT}','Cat','cat');`);
let C, V, A;
await as(T, async()=>{
  C=(await q(`select public.create_course_draft('Watch Course','${CAT}') as id`)).rows[0].id;
  const sec=(await q(`insert into public.course_sections (course_id,title,is_published) values ('${C}','S',true) returning id`)).rows[0].id;
  V=(await q(`insert into public.lessons (section_id,title,lesson_type,video_provider,video_asset_id,status,duration_seconds) values ('${sec}','Video','video','youtube','abc','published',100) returning id`)).rows[0].id;
  A=(await q(`insert into public.lessons (section_id,title,lesson_type,status) values ('${sec}','Article','article','published') returning id`)).rows[0].id;
});
await db.exec(`select set_config('request.jwt.claims','',false); update public.courses set status='published' where id='${C}'; insert into public.enrollments (student_id,course_id,source) values ('${S}','${C}','free');`);
const backdate = (secs) => db.exec(`reset role; update public.lesson_progress set last_heartbeat_at = last_heartbeat_at - interval '${secs} seconds' where student_id='${S}' and lesson_id='${V}';`);

await as(S, async()=>{
  ok((await q(`insert into public.lesson_progress (lesson_id,status,completed_at) values ('${V}','completed',now())`)).err,"direct insert of progress refused");
  ok((await q(`select public.set_lesson_completed('${V}',true)`)).code==="P0001","cannot complete unwatched video");
  const r0=(await q(`select * from public.record_video_watch('${V}',0,100)`)).rows[0]; ok(r0.watched_seconds===0 && r0.duration_seconds===100,"first heartbeat starts tracking",JSON.stringify(r0));
});
// Skip ahead: jump to 95s after only 5 real seconds -> at most 5*2+3 credited
await backdate(5);
await as(S, async()=>{
  const r=(await q(`select * from public.record_video_watch('${V}',95,100)`)).rows[0];
  ok(r.watched_seconds<=13 && !r.can_complete,"skipping ahead is not credited",JSON.stringify(r));
  ok(r.max_position_seconds<=13,"furthest point stays where actually watched",JSON.stringify(r));
  ok((await q(`select public.set_lesson_completed('${V}',true)`)).code==="P0001","still cannot complete after skipping");
  ok((await q(`select * from public.record_video_watch('${V}',0,100)`)).rows[0].watched_seconds===r.watched_seconds,"rewinding adds nothing");
});
// Watch normally in 10-second steps until 90 seconds
let last;
for (let pos=10; pos<=90; pos+=10) { await backdate(10); await as(S, async()=>{ last=(await q(`select * from public.record_video_watch('${V}',${pos},100)`)).rows[0]; }); }
ok(last.watched_seconds>=90 && last.can_complete && !last.completed,"real watching unlocks completion at 90%",JSON.stringify(last));
await as(S, async()=>{
  ok(!(await q(`select public.set_lesson_completed('${V}',true)`)).err,"can complete after 90% watched");
  ok((await q(`select status from public.lesson_progress where lesson_id='${V}'`)).rows[0].status==="completed","video lesson completed");
  ok(!(await q(`select public.set_lesson_completed('${A}',true)`)).err,"article lessons complete without watching");
  ok((await q(`update public.lesson_progress set watched_seconds=100 where lesson_id='${V}'`)).err,"cannot write watch time directly");
});
await as(O, async()=>{
  ok((await q(`select * from public.record_video_watch('${V}',10,100)`)).code==="42501","non-enrolled user cannot record");
  ok((await q(`select public.set_lesson_completed('${A}',true)`)).code==="42501","non-enrolled user cannot complete");
});
const { pass, fail } = result();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
