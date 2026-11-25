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
  const senderEmail = process.env.EMAIL_FROM;

  if (!apiKey || !senderEmail) {
    throw new Error("Не задано BREVO_API_KEY або EMAIL_FROM");
  }

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: { name: "Family Budget", email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    // Причину відмови Brevo лишаємо в логах, назовні не віддаємо
    console.error("Brevo email error:", await response.text());
    throw new Error("Не вдалося надіслати електронний лист");
  }
}
