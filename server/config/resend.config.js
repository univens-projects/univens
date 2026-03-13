const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

const sendEmail = async (toEmail) => {
  try {
    const { data, error } = await resend.emails.send({
      from: 'Univens <onboarding@resend.dev>', // You can update this once you have a custom domain verified in Resend
      to: [toEmail],
      subject: 'Thank You For Visiting Univens',
      html: `
        <h1>Your Response has been Recorded</h1>
        <p>Have a nice day 👋</p>
        <img src="${process.env.SRC || 'https://via.placeholder.com/400'}" width="400">
      `,
    });

    if (error) {
      console.error("Resend Error:", error);
      return false;
    }

    console.log("Email sent successfully via Resend:", data.id);
    return true;
  } catch (err) {
    console.error("Resend Catch Error:", err.message);
    return false;
  }
};

module.exports = sendEmail;
