import nodemailer from 'nodemailer';

// Configure the transporter
const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

export async function sendEmail(to: string, subject: string, htmlContent: string) {
    try {
        const info = await transporter.sendMail({
            from: `"PreVue Interview" <${process.env.SMTP_USER}>`,
            to,
            subject,
            html: htmlContent,
        });
        console.log(`📧 Real email sent to ${to} (Message ID: ${info.messageId})`);
        return true;
    } catch (error) {
        console.error(`❌ Error sending email to ${to}:`, error);
        return false;
    }
}

export async function sendInterviewInvite(email: string, title: string, isNewUser: boolean) {
    const subject = isNewUser
        ? `Create your PreVue account to take the interview for '${title}'`
        : `You've been invited to interview for '${title}' on PreVue`;

    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    // Use ?mode= param which Auth.tsx actually reads (not ?tab=)
    const link = isNewUser ? `${baseUrl}/auth?mode=signup&role=candidate` : `${baseUrl}/auth?mode=signin`;
    const actionText = isNewUser ? 'Create Account' : 'Sign In & View Interview';
    
    const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #2563eb; color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">PreVue Interview</h1>
        </div>
        <div style="padding: 20px; background-color: #ffffff;">
            <h2 style="color: #333333; margin-top: 0;">Interview Invitation</h2>
            <p style="color: #555555; font-size: 16px; line-height: 1.5;">You have been invited to participate in an AI-conducted interview for the position of <strong>${title}</strong>.</p>
            ${isNewUser 
                ? `<p style="color: #555555; font-size: 16px; line-height: 1.5;">To get started, you will need to create a PreVue account using this email address.</p>` 
                : `<p style="color: #555555; font-size: 16px; line-height: 1.5;">Please log in to your PreVue candidate dashboard to begin your interview.</p>`}
            <div style="text-align: center; margin: 30px 0;">
                <a href="${link}" style="display: inline-block; padding: 12px 24px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">${actionText}</a>
            </div>
            <p style="color: #888888; font-size: 14px; margin-bottom: 0;">If the button doesn't work, copy and paste this link into your browser:<br><a href="${link}" style="color: #2563eb;">${link}</a></p>
        </div>
    </div>
    `;

    return sendEmail(email, subject, htmlContent);
}

export async function sendAccountInvite(email: string) {
    const subject = `Create your PreVue account to participate in an interview`;
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    // Use ?mode= param which Auth.tsx actually reads
    const link = `${baseUrl}/auth?mode=signup&role=candidate`;
    
    const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #2563eb; color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">PreVue Interviews</h1>
        </div>
        <div style="padding: 20px; background-color: #ffffff;">
            <h2 style="color: #333333; margin-top: 0;">Account Creation Required</h2>
            <p style="color: #555555; font-size: 16px; line-height: 1.5;">You have been added as a candidate for an upcoming AI-conducted interview on PreVue.</p>
            <p style="color: #555555; font-size: 16px; line-height: 1.5;">To participate, you must register a new account using this email address.</p>
            <div style="text-align: center; margin: 30px 0;">
                <a href="${link}" style="display: inline-block; padding: 12px 24px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">Create Account</a>
            </div>
        </div>
    </div>
    `;

    return sendEmail(email, subject, htmlContent);
}
