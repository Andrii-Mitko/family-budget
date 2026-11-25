const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

type SendEmailParams = {
  to: string;
  subject: string;
  htmlContent: string;
};

export async function sendEmail({
  to,
  subject,
  htmlContent,
}: SendEmailParams): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;

  if (!apiKey) {
    throw new Error("Не задано BREVO_API_KEY");
  }

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: "Family Budget",
        email: "andreymit123.1975@gmail.com",
      },
      to: [{ email: to }],
      subject,
      htmlContent,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("Brevo email error:", error);
    throw new Error("Не вдалося надіслати електронний лист");
  }
}
