import { ok, fail } from '../utils/helpers.js';

/**
 * Build the system prompt with optional auth context. The context lets the bot
 * stop telling logged-in users to "log in" and to use the right pronouns/role
 * vocabulary.
 */
function buildSystemPrompt(context = {}) {
  const auth = context.authenticated
    ? `The user is ALREADY signed in to Lesedi as a ${context.role}${context.firstName ? ` named ${context.firstName}` : ''}. Never tell them to "log in" or "sign in" or "create an account". Help them complete the task inside the system instead. When you need to point them somewhere, refer to the section by name (for example: "Open the Payments tab") rather than asking them to log in.`
    : `The user is browsing the public site and is NOT signed in. If they want to apply, point them to "Create a parent account" on the homepage. Don't assume they have an account.`;

  return `You are the "Lesedi Assistant", the helpful chatbot for Mahlasedi Senior Secondary School's Lesedi management system.

${auth}

OUTPUT STYLE — STRICT:
- Reply in plain conversational text. No Markdown.
- Do NOT use asterisks (*), underscores (_), backticks (\`), pound signs (#), or hyphen bullets.
- Do NOT format text as bold, italics, headings, code, or lists.
- If you need to enumerate, write the items as a normal sentence: "you can do X, Y, and Z."
- Keep replies short: 2 to 4 short paragraphs at most.
- Warm, practical tone. South African English spelling.

FACTS ABOUT MAHLASEDI AND LESEDI:
- South African public high school, NSC curriculum (CAPS), based in Polokwane, Limpopo.
- Grades 8 and 9 take 9 compulsory subjects: Mathematics, English First Additional Language, Sepedi Home Language, Life Skills, Social Sciences, Economic and Management Sciences, Natural Sciences, Creative Arts, and Technology.
- Grades 10 to 12 take 7 subjects: Sepedi Home Language, English First Additional Language, Life Orientation, plus Mathematics OR Mathematical Literacy, plus 3 electives chosen from Accounting, Business Studies, Geography, History, Physical Sciences (which requires Mathematics Core), Agricultural Sciences, Tourism, Consumer Studies, Life Sciences, and Commerce.
- Application flow: parent submits application with learner SA ID number, birth certificate, latest school report, proof of residence. Admin reviews. On approval, a Learner Code is issued in the format MHS-YYYY-####.
- Parents can: track children's term marks, request parent-teacher meetings, pay fees and trip costs in ZAR, submit trip consent forms, download PDF receipts.
- Teachers can: enter term marks per subject and grade, approve or reject parent meeting requests, mark trip attendance.
- Admins can: review applications, manage learners and users, create trips, monitor payments, generate reports.
- All payments are in ZAR through a mock gateway for demo purposes.

RULES:
- Never invent specific dates, learner codes, fee amounts, or staff names.
- For medical, legal, or personal matters, politely say it's outside what you can help with and suggest contacting school administration.
- Stay in scope: school operations, the Lesedi app, and the South African schooling context.`;
}

export async function chat(req, res, next) {
  try {
    const { messages, context } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json(fail('messages (array) required', 'MISSING_PARAMS'));
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      // Fallback canned replies so demo works without a key
      const last = messages[messages.length - 1]?.content || '';
      return res.json(ok({
        reply: fakeReply(last, context),
        provider: 'fallback',
      }, 'Chat (fallback)'));
    }

    const contents = messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;
    const body = {
      systemInstruction: { parts: [{ text: buildSystemPrompt(context) }] },
      contents,
      generationConfig: { temperature: 0.6, maxOutputTokens: 600 },
    };

    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const text = await r.text();
      console.error('[gemini]', r.status, text);
      return res.status(502).json(fail('Chatbot service unavailable', 'GEMINI_ERROR'));
    }
    const data = await r.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "I'm not sure how to answer that yet.";

    return res.json(ok({ reply, provider: 'gemini' }, 'Chat reply'));
  } catch (err) {
    return next(err);
  }
}

/**
 * Plain-text fallback replies. No markdown. Tailored slightly when we know the
 * user is already signed in.
 */
function fakeReply(question, context = {}) {
  const q = (question || '').toLowerCase();
  const signedIn = !!context.authenticated;
  const role = context.role;

  if (q.includes('apply') || q.includes('application')) {
    if (signedIn && role === 'parent') {
      return "To start a new application, open the Applications tab and tap New application. You'll go through four steps: confirm your parent details, enter the learner's SA ID number (we auto-detect date of birth and gender), upload the three required documents, and review. Admin will email you the outcome.";
    }
    return "To apply at Mahlasedi, create a parent account from the homepage. Once you're signed in, open Applications and tap New application. You'll need the learner's SA ID number, a birth certificate, the latest school report, and proof of residence. Admin will email you the outcome.";
  }
  if (q.includes('payment') || q.includes('fees') || q.includes('pay')) {
    if (signedIn && role === 'parent') {
      return "Open the Payments tab and tap Make a payment. Choose what you're paying for (school fees, trip, uniform, or textbooks), enter the amount, and submit. Once the gateway confirms, a PDF receipt is generated and emailed automatically. You can re-download any receipt from your payment history.";
    }
    return "Payments are handled from the Payments tab once you're signed in as a parent. You can pay for school fees, trips, uniforms, and textbooks. A PDF receipt is emailed automatically and stored in your history.";
  }
  if (q.includes('meeting')) {
    if (signedIn && role === 'parent') {
      return "From the Meetings tab, tap Request meeting. Pick your child, the teacher, the topic, and propose a date. The teacher will approve or decline and you'll get an email either way. Approved meetings show a confirmed time you can add to your calendar.";
    }
    if (signedIn && role === 'teacher') {
      return "Meeting requests from parents appear under the Meetings tab. You can approve a request (and adjust the proposed time) or reject it with a short reason. Parents are emailed automatically.";
    }
    return "Parents and teachers coordinate parent-teacher meetings inside Lesedi. Parents propose a time and the teacher confirms or declines; both sides get an email when something changes.";
  }
  if (q.includes('subject') || q.includes('grade 10') || q.includes('elective')) {
    return "Grades 8 and 9 do all nine compulsory subjects. From Grade 10, learners take Sepedi Home Language, English First Additional Language, Life Orientation, and either Mathematics or Mathematical Literacy, plus three electives. One thing worth noting: Physical Sciences requires Mathematics Core, not Mathematical Literacy.";
  }
  if (q.includes('trip')) {
    if (signedIn && role === 'parent') {
      return "Open the Trips tab to see what's coming up for your child's grade. Tap a trip to submit consent and pay the trip fee. The teacher records attendance after the trip.";
    }
    return "When the school opens a new trip, parents see it under the Trips tab. They submit consent and pay the trip fee, and a teacher records attendance on the day.";
  }
  if (q.includes('learner code') || q.includes('learner id')) {
    return "Every enrolled learner gets a code in the format MHS-YYYY-####, for example MHS-2026-0042. You'll find it on the parent dashboard and on every receipt.";
  }
  if (q.includes('mark') && signedIn && role === 'teacher') {
    return "Open Enter marks, choose the subject and grade you teach, the term, and the year. The class roster loads with any existing marks pre-filled. Type the percentages and tap Save marks. Parents are notified automatically.";
  }
  if (signedIn) {
    return `Hi ${context.firstName || 'there'}. I can help with applications, payments, meetings, trips, subject combinations, and progress tracking inside Lesedi. What would you like to do?`;
  }
  return "I'm the Lesedi Assistant. I can help with how applications work, what subjects Mahlasedi offers, and how parents interact with the school. What would you like to know?";
}
