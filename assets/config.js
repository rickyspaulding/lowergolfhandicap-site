/* Kit signup — the only place that connects the email form.
   Connected Jan 1, 2027 to the Kit form "Handicap calculator" (10432038).
   Empty kitFormAction to turn signup off; the site then links to the drill plan.

   When the Kit form exists:
   1. Open the form in Kit → Embed → HTML.
   2. Paste the form's action URL (it must start with https://) into kitFormAction.
   3. Keep the email field name email_address. The site already uses that name.
   4. Set lessonsFieldName to the Kit custom field that should record the
      optional "virtual golf lessons" checkbox. Kit's free plan can tag subscribers.
   5. Set kitFormId and kitFormIdField only if the embed HTML includes a hidden
      id field. Most Kit embeds only need the action URL.
   6. planUrl is where the placeholder message sends people until a 30-day PDF exists.
*/
window.LGH_CONFIG = {
  kitFormAction: "https://app.kit.com/forms/10432038/subscriptions",
  kitFormId: "",
  kitFormIdField: "form_id",
  lessonsFieldName: "fields[lessons_waitlist]",
  lessonsFieldValue: "yes",
  planUrl: "/drill-plan.html",
  // Kit form "Golf quiz" (10432518). It has no confirmation email and sends people to /my-plan/.
  quizFormAction: "https://app.kit.com/forms/10432518/subscriptions",
  weakSpotFieldName: "fields[biggest_golf_struggle]",
  // Kit custom field "Signup Source". Shows which link or page a signup came from.
  sourceFieldName: "fields[signup_source]"
};
