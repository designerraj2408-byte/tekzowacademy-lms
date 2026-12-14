import { freshDb, makeHelpers } from "./harness.mjs";
const db = await freshDb();
const { ok, as, q, result } = makeHelpers(db);

const STU="a1111111-0000-0000-0000-000000000001", OTH="a1111111-0000-0000-0000-000000000002", TCH="a1111111-0000-0000-0000-000000000003";
const C="cccccccc-0000-0000-0000-0000000000f1", A1="11111111-aaaa-0000-0000-000000000001", A2="11111111-aaaa-0000-0000-000000000002", Q="22222222-bbbb-0000-0000-000000000001";
const Q1="33333333-cccc-0000-0000-000000000001", Q2="33333333-cccc-0000-0000-000000000002";
await db.exec(`
insert into auth.users (id, email, raw_user_meta_data) values ('${STU}','s@t','{"full_name":"Stu"}'),('${OTH}','o@t','{"full_name":"Oth"}'),('${TCH}','t@t','{"full_name":"Teach"}');
insert into public.user_roles (user_id, role) values ('${TCH}','teacher');
insert into public.categories (id,name,slug) values ('aaaaaaaa-0000-0000-0000-0000000000f1','Cat','cat-a');
insert into public.courses (id, category_id, title, slug, status) values ('${C}','aaaaaaaa-0000-0000-0000-0000000000f1','Assess','assess','published');
insert into public.course_instructors (course_id, instructor_id) values ('${C}','${TCH}');
insert into public.enrollments (student_id, course_id) values ('${STU}','${C}');
insert into public.assignments (id, course_id, title, is_published, allow_resubmission, due_at, allow_late) values
 ('${A1}','${C}','Essay',true,false,null,true), ('${A2}','${C}','Closed',true,false,now()-interval '1 day',false);
insert into public.quizzes (id, course_id, title, is_published, pass_percentage, max_attempts, time_limit_seconds) values ('${Q}','${C}','Quiz 1',true,50,2,600);
insert into public.quiz_questions (id, quiz_id, question_type, prompt, options_json, correct_answer_json, points, sort_order) values
 ('${Q1}','${Q}','single','Q1','[{"id":"a","text":"A"},{"id":"b","text":"B"}]','["a"]',1,1),
 ('${Q2}','${Q}','multiple','Q2','[{"id":"a","text":"A"},{"id":"b","text":"B"},{"id":"c","text":"C"}]','["a","c"]',2,2);
`);


await as(STU, async () => {
  ok((await q("select * from public.quiz_questions")).rows?.length === 0, "student cannot read answer keys");
  ok((await q("select question_snapshot from public.quiz_attempts")).code === "42501", "student cannot select attempt snapshots");
  const s1 = await q(`select * from public.start_quiz_attempt('${Q}')`);
  const att = s1.rows?.[0];
  ok(att?.attempt_number === 1, "first attempt starts", s1.msg ?? "");
  ok(att && !JSON.stringify(att.questions).includes("correct"), "start payload has no answer keys");
  ok(att?.expires_at, "timed quiz gets an expiry");
  const again = await q(`select * from public.start_quiz_attempt('${Q}')`);
  ok(again.rows?.[0]?.attempt_id === att?.attempt_id, "starting again resumes the open attempt", again.msg ?? "");
  const open = await q(`select * from public.get_open_attempt('${att.attempt_id}')`);
  ok(open.rows?.[0] && !JSON.stringify(open.rows[0]).includes("correct"), "get_open_attempt hides keys", open.msg ?? "");
  await q(`select public.save_quiz_answers('${att.attempt_id}', '{"${Q1}":["b"]}')`);
  ok((await q(`select answers_json from public.quiz_attempts where id='${att.attempt_id}'`)).rows?.[0]?.answers_json?.[Q1]?.[0] === "b", "autosave stores answers");
  ok((await q(`select * from public.get_attempt_review('${att.attempt_id}')`)).rows?.length === 0, "no review before submit");
  const r1 = await q(`select * from public.submit_quiz_attempt('${att.attempt_id}', '{"${Q1}":["a"],"${Q2}":["a"]}')`);
  ok(Number(r1.rows?.[0]?.score) === 1 && Number(r1.rows?.[0]?.max_score) === 3 && r1.rows[0].passed === false, "partial multi-select earns nothing", JSON.stringify(r1.rows ?? r1.msg));
  const r1b = await q(`select * from public.submit_quiz_attempt('${att.attempt_id}', '{"${Q1}":["a"],"${Q2}":["a","c"]}')`);
  ok(Number(r1b.rows?.[0]?.score) === 1, "resubmitting a closed attempt can't change the score");
  const att2 = (await q(`select * from public.start_quiz_attempt('${Q}')`)).rows?.[0];
  ok(att2?.attempt_number === 2, "second attempt");
  const r2 = await q(`select * from public.submit_quiz_attempt('${att2.attempt_id}', '{"${Q1}":["a"],"${Q2}":["c","a","a"]}')`);
  ok(Number(r2.rows?.[0]?.score) === 3 && r2.rows[0].passed === true && Number(r2.rows[0].percentage) === 100, "exact set match scores full", JSON.stringify(r2.rows ?? r2.msg));
  const r3 = await q(`select * from public.start_quiz_attempt('${Q}')`);
  ok(r3.code === "P0001" && /No attempts left/.test(r3.msg), "max attempts enforced", r3.msg);
  const rev = await q(`select * from public.get_attempt_review('${att2.attempt_id}')`);
  ok(JSON.stringify(rev.rows?.[0]?.questions ?? "").includes("correct"), "review shows answers after submit");
  ok((await q("update public.quiz_attempts set score = 99")).code === "42501", "student cannot edit attempt scores");

  const sub = await q(`insert into public.assignment_submissions (assignment_id, text_answer) values ('${A1}', 'My essay')`);
  ok(!sub.err, "student submits assignment", sub.msg ?? "");
  const resub = await q(`update public.assignment_submissions set text_answer = 'again' where assignment_id = '${A1}'`);
  ok(resub.code === "P0001", "resubmission blocked when not allowed", resub.msg ?? "");
  ok((await q("update public.assignment_submissions set score = 100")).code === "42501", "student cannot set a score");
  const late = await q(`insert into public.assignment_submissions (assignment_id, text_answer) values ('${A2}', 'late')`);
  ok(late.code === "P0001" && /due date/.test(late.msg), "late submission blocked", late.msg ?? "");
  const badPath = await q(`insert into public.assignment_submissions (assignment_id, file_path) values ('${A2}', 'someone/x/f.pdf')`);
  ok(!!badPath.err, "foreign file path rejected", badPath.msg ?? "");
  const empty = await q(`insert into public.assignment_submissions (assignment_id, text_answer) values ('${A2}', '   ')`);
  ok(!!empty.err, "empty submission rejected");
  const g = await q(`select public.grade_submission((select id from public.assignment_submissions limit 1), 100, 'self')`);
  ok(g.code === "42501", "student cannot grade", g.msg ?? "");
  ok((await q("select * from public.notifications where type='enrolled'")).rows?.length === 1, "enrolment notification");
  ok((await q(`insert into public.notifications (user_id, type, title) values ('${STU}','x','spoof')`)).code === "42501", "students cannot create notifications");
});

await as(OTH, async () => {
  ok((await q("select * from public.assignment_submissions")).rows?.length === 0, "other student can't read submissions");
  ok((await q("select * from public.assignments")).rows?.length === 0, "non-enrolled can't see assignments");
  const s = await q(`select * from public.start_quiz_attempt('${Q}')`);
  ok(s.code === "42501", "non-enrolled can't start quiz", s.msg ?? "");
  ok((await q("select * from public.notifications")).rows?.length === 0, "can't read others' notifications");
  const attId = (await db.query("select id from public.quiz_attempts limit 1").catch(()=>({rows:[]}))).rows[0]?.id;
  ok(!attId, "can't see others' attempts");
});

const subId = (await db.query("select id from public.assignment_submissions limit 1")).rows[0].id;
await as(TCH, async () => {
  ok((await q("select * from public.notifications where type='submission_received'")).rows?.length === 1, "instructor notified of submission");
  ok((await q("select * from public.quiz_questions")).rows?.length === 2, "instructor reads questions");
  ok((await q(`select full_name from public.profiles where id='${STU}'`)).rows?.[0]?.full_name === "Stu", "instructor sees enrolled student's name");
  ok((await q(`select full_name from public.profiles where id='${OTH}'`)).rows?.length === 0, "instructor can't see non-enrolled profiles");
  const bad = await q(`select public.grade_submission('${subId}', 500, 'x')`);
  ok(bad.code === "22023", "score above max rejected", bad.msg ?? "");
  const g = await q(`select public.grade_submission('${subId}', 87.5, 'Good work')`);
  ok(!g.err, "instructor grades", g.msg ?? "");
  ok((await q("select * from public.notifications where type='submission_received'")).rows?.length === 1, "grading doesn't re-notify instructor");
});
await as(OTH, async () => {
  const g = await q(`select public.grade_submission('${subId}', 1, 'x')`);
  ok(g.code === "42501", "non-instructor cannot grade");
});
await as(STU, async () => {
  const s = (await q("select status, score, feedback from public.assignment_submissions")).rows?.[0];
  ok(s?.status === "graded" && Number(s.score) === 87.5 && s.feedback === "Good work", "student sees grade + feedback", JSON.stringify(s));
  ok((await q("select * from public.notifications where type='assignment_graded'")).rows?.length === 1, "student notified of grade");
  ok(!(await q("update public.notifications set read_at = now()")).err, "student marks own notifications read");
  ok((await q("update public.notifications set title = 'x'")).code === "42501", "can't edit notification text");
});
await as(STU, async () => {
  // timed-out attempt: start on a fresh quiz, force expiry, then start again closes it
  await db.exec("reset role;");
  await db.exec(`insert into public.quizzes (id, course_id, title, is_published, time_limit_seconds) values ('22222222-bbbb-0000-0000-000000000009','${C}','Timed',true,60);
    insert into public.quiz_questions (quiz_id, prompt, options_json, correct_answer_json) values ('22222222-bbbb-0000-0000-000000000009','T','[{"id":"a","text":"A"}]','["a"]');`);
  await db.exec(`set role authenticated;`);
  const a = (await q(`select * from public.start_quiz_attempt('22222222-bbbb-0000-0000-000000000009')`)).rows[0];
  await db.exec("reset role;"); await db.exec(`update public.quiz_attempts set expires_at = now() - interval '5 minutes' where id='${a.attempt_id}'`); await db.exec("set role authenticated;");
  const late = await q(`select * from public.submit_quiz_attempt('${a.attempt_id}', '{"x":["a"]}')`);
  ok(late.rows?.[0] && Number(late.rows[0].score) === 0, "answers after time limit (+60s grace) are ignored", JSON.stringify(late.rows ?? late.msg));
});
const { pass, fail } = result();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
