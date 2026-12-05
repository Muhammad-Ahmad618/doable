import { emailjs } from "@/utils/transporter.js";

export const feedbackService = async (
  username: string | undefined,
  email: string | undefined,
  message: string,
  type: "bug" | "general" | "idea",
) => {
  const valid_type = ["general", "bug", "idea"];
  const feedbackType = valid_type.includes(type) ? type : "general";

  await emailjs.send(
    process.env.EMAILJS_SERVICE_ID!,
    process.env.EMAILJS_FEEDBACK_TEMPLATE_ID!,
    {
      email: process.env.EMAIL,
      feedback_type: feedbackType,
      user_name: username,
      user_email: email,
      message: message,
    },
  );
};
