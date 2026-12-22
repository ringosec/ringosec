// Emails the owner through Cloudflare's own binding: no library, no other company.
// Says only what arrived; the content stays in the database, behind /admin.
// Off until both the EMAIL binding and the ALERT_TO secret exist. Never throws:
// a failed alert must not lose the visitor's message.
export async function notify(env, subject) {
  if (!env.EMAIL || !env.ALERT_TO) return;
  try {
    await env.EMAIL.send({ to: env.ALERT_TO, from: 'alerts@ringosec.com', subject: `[Ringo] ${subject}`, text: `${subject}\n\nhttps://ringosec.com/admin` });
  } catch (error) {
    console.error('alert not sent:', error?.message);
  }
}
