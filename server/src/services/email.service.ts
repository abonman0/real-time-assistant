import nodemailer from 'nodemailer';

// Email transporter configuration
// For production, use real SMTP credentials (Gmail, SendGrid, etc.)
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER || 'practiceesreal@gmail.com',
        pass: process.env.SMTP_PASS || 'ibje zkyy sfkb ssye'
    }
});

// Generate 6-digit verification code
export function generateVerificationCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// Send 2FA verification email
export async function send2FAEmail(to: string, code: string, userName: string): Promise<boolean> {
    try {
        console.log("📧 Email service - SMTP config:", {
            host: process.env.SMTP_HOST || 'practiceesreal@gmail.com',
            port: process.env.SMTP_PORT || '587',
            user: process.env.SMTP_USER ? '***configured***' : 'NOT CONFIGURED',
            pass: process.env.SMTP_PASS ? '***configured***' : 'NOT CONFIGURED'
        });

        const mailOptions = {
            from: `"SpeakAI Security" <${process.env.SMTP_USER || 'noreply@speakai.com'}>`,
            to: to,
            subject: 'Your SpeakAI Login Verification Code',
            html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Verification Code</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
                <table role="presentation" style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td align="center" style="padding: 40px 0;">
                            <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);">
                                <!-- Header -->
                                <tr>
                                    <td style="padding: 40px 40px 20px 40px; text-align: center; background: linear-gradient(135deg, #4A6CF7 0%, #7C3AED 100%); border-radius: 16px 16px 0 0;">
                                        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">🔐 SpeakAI</h1>
                                        <p style="margin: 10px 0 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Security Verification</p>
                                    </td>
                                </tr>
                                
                                <!-- Body -->
                                <tr>
                                    <td style="padding: 40px;">
                                        <h2 style="margin: 0 0 20px 0; color: #1a1a2e; font-size: 22px; font-weight: 600;">
                                            Hello, ${userName}! 👋
                                        </h2>
                                        
                                        <p style="margin: 0 0 30px 0; color: #4a5568; font-size: 16px; line-height: 1.6;">
                                            We received a login request for your SpeakAI account. Use the verification code below to complete your sign-in:
                                        </p>
                                        
                                        <!-- Verification Code Box -->
                                        <div style="background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%); border-radius: 12px; padding: 30px; text-align: center; margin: 0 0 30px 0; border: 2px dashed #4A6CF7;">
                                            <p style="margin: 0 0 10px 0; color: #64748b; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Your Verification Code</p>
                                            <div style="font-size: 42px; font-weight: 700; color: #4A6CF7; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                                                ${code}
                                            </div>
                                        </div>
                                        
                                        <p style="margin: 0 0 20px 0; color: #4a5568; font-size: 14px; line-height: 1.6;">
                                            ⏱️ This code will expire in <strong>10 minutes</strong>.
                                        </p>
                                        
                                        <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px 20px; border-radius: 0 8px 8px 0; margin: 0 0 30px 0;">
                                            <p style="margin: 0; color: #92400e; font-size: 14px;">
                                                <strong>⚠️ Security Notice:</strong> If you didn't request this code, please ignore this email. Someone may have entered your email address by mistake.
                                            </p>
                                        </div>
                                        
                                        <p style="margin: 0; color: #64748b; font-size: 14px;">
                                            Need help? Contact us at <a href="mailto:support@speakai.com" style="color: #4A6CF7; text-decoration: none;">support@speakai.com</a>
                                        </p>
                                    </td>
                                </tr>
                                
                                <!-- Footer -->
                                <tr>
                                    <td style="padding: 30px 40px; background-color: #f8fafc; border-radius: 0 0 16px 16px; text-align: center;">
                                        <p style="margin: 0 0 10px 0; color: #94a3b8; font-size: 12px;">
                                            © 2025 SpeakAI. All rights reserved.
                                        </p>
                                        <p style="margin: 0; color: #94a3b8; font-size: 12px;">
                                            This is an automated message. Please do not reply to this email.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        `
        };

        try {
            await transporter.sendMail(mailOptions);
            console.log(`✅ 2FA email sent successfully to ${to}`);
            return true;
        } catch (error: any) {
            console.error('❌ Failed to send 2FA email:', error);
            console.error('Error details:', {
                message: error.message,
                code: error.code,
                response: error.response
            });
            return false;
        }
    } catch (error: any) {
        console.error('❌ Email service error (transporter/config):', error);
        return false;
    }
}

export async function sendPasswordResetEmail(to: string, resetLink: string, userName: string): Promise<boolean> {
    const mailOptions = {
        from: `"SpeakAI Security" <${process.env.SMTP_USER || 'noreply@speakai.com'}>`,
        to: to,
        subject: 'Reset Your SpeakAI Password',
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Password Reset</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
                <table role="presentation" style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td align="center" style="padding: 40px 0;">
                            <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);">
                                <tr>
                                    <td style="padding: 40px 40px 20px 40px; text-align: center; background: linear-gradient(135deg, #4A6CF7 0%, #7C3AED 100%); border-radius: 16px 16px 0 0;">
                                        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">🔒 SpeakAI</h1>
                                        <p style="margin: 10px 0 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Password Reset</p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 40px;">
                                        <h2 style="margin: 0 0 16px 0; color: #1a1a2e; font-size: 22px; font-weight: 600;">Hello, ${userName}!</h2>
                                        <p style="margin: 0 0 24px 0; color: #4a5568; font-size: 16px; line-height: 1.6;">
                                            We received a request to reset your password. Click the button below to set a new password.
                                        </p>
                                        <div style="text-align: center; margin: 0 0 24px 0;">
                                            <a href="${resetLink}" style="display: inline-block; background: #4A6CF7; color: #ffffff; padding: 14px 22px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 16px;">
                                                Reset Password
                                            </a>
                                        </div>
                                        <p style="margin: 0 0 24px 0; color: #64748b; font-size: 14px; line-height: 1.6;">
                                            If the button doesn't work, copy and paste this link into your browser:<br/>
                                            <a href="${resetLink}" style="color: #4A6CF7; text-decoration: none; word-break: break-all;">${resetLink}</a>
                                        </p>
                                        <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px 20px; border-radius: 0 8px 8px 0;">
                                            <p style="margin: 0; color: #92400e; font-size: 14px;">
                                                <strong>⚠️ Security Notice:</strong> If you didn't request this, you can ignore this email.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 30px 40px; background-color: #f8fafc; border-radius: 0 0 16px 16px; text-align: center;">
                                        <p style="margin: 0; color: #94a3b8; font-size: 12px;">© 2025 SpeakAI. All rights reserved.</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`✅ Password reset email sent to ${to}`);
        return true;
    } catch (error: any) {
        console.error('❌ Failed to send password reset email:', error);
        return false;
    }
}

// Send 2FA enabled notification email
export async function send2FAEnabledEmail(to: string, userName: string): Promise<boolean> {
    const mailOptions = {
        from: `"SpeakAI Security" <${process.env.SMTP_USER || 'noreply@speakai.com'}>`,
        to: to,
        subject: 'Two-Factor Authentication Enabled - SpeakAI',
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <title>2FA Enabled</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
                <table role="presentation" style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td align="center" style="padding: 40px 0;">
                            <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);">
                                <tr>
                                    <td style="padding: 40px 40px 20px 40px; text-align: center; background: linear-gradient(135deg, #10B981 0%, #059669 100%); border-radius: 16px 16px 0 0;">
                                        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">✅ SpeakAI</h1>
                                        <p style="margin: 10px 0 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Security Update</p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 40px;">
                                        <h2 style="margin: 0 0 20px 0; color: #1a1a2e; font-size: 22px;">
                                            Two-Factor Authentication Enabled! 🎉
                                        </h2>
                                        <p style="color: #4a5568; font-size: 16px; line-height: 1.6;">
                                            Hello ${userName},<br><br>
                                            Two-factor authentication has been successfully enabled on your SpeakAI account. From now on, you'll receive a verification code via email each time you log in.
                                        </p>
                                        <p style="color: #4a5568; font-size: 16px; line-height: 1.6;">
                                            This adds an extra layer of security to your account. If you didn't make this change, please contact us immediately.
                                        </p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 30px 40px; background-color: #f8fafc; border-radius: 0 0 16px 16px; text-align: center;">
                                        <p style="margin: 0; color: #94a3b8; font-size: 12px;">© 2025 SpeakAI. All rights reserved.</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Failed to send 2FA enabled email:', error);
        return false;
    }
}

// Send 2FA disabled notification email
export async function send2FADisabledEmail(to: string, userName: string): Promise<boolean> {
    const mailOptions = {
        from: `"SpeakAI Security" <${process.env.SMTP_USER || 'noreply@speakai.com'}>`,
        to: to,
        subject: 'Two-Factor Authentication Disabled - SpeakAI',
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <title>2FA Disabled</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
                <table role="presentation" style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td align="center" style="padding: 40px 0;">
                            <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);">
                                <tr>
                                    <td style="padding: 40px 40px 20px 40px; text-align: center; background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%); border-radius: 16px 16px 0 0;">
                                        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">⚠️ SpeakAI</h1>
                                        <p style="margin: 10px 0 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Security Update</p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 40px;">
                                        <h2 style="margin: 0 0 20px 0; color: #1a1a2e; font-size: 22px;">
                                            Two-Factor Authentication Disabled
                                        </h2>
                                        <p style="color: #4a5568; font-size: 16px; line-height: 1.6;">
                                            Hello ${userName},<br><br>
                                            Two-factor authentication has been disabled on your SpeakAI account. You will no longer receive verification codes when logging in.
                                        </p>
                                        <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px 20px; border-radius: 0 8px 8px 0; margin: 20px 0;">
                                            <p style="margin: 0; color: #92400e; font-size: 14px;">
                                                <strong>⚠️ Warning:</strong> Your account is now less secure. We recommend keeping 2FA enabled for maximum protection.
                                            </p>
                                        </div>
                                        <p style="color: #4a5568; font-size: 16px; line-height: 1.6;">
                                            If you didn't make this change, please secure your account immediately by changing your password.
                                        </p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 30px 40px; background-color: #f8fafc; border-radius: 0 0 16px 16px; text-align: center;">
                                        <p style="margin: 0; color: #94a3b8; font-size: 12px;">© 2025 SpeakAI. All rights reserved.</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Failed to send 2FA disabled email:', error);
        return false;
    }
}

// Send email verification code (for signup)
export async function sendEmailVerificationCode(to: string, code: string, userName: string): Promise<boolean> {
    const mailOptions = {
        from: `"SpeakAI" <${process.env.SMTP_USER || 'noreply@speakai.com'}>`,
        to: to,
        subject: 'Verify Your SpeakAI Email Address',
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Email Verification</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
                <table role="presentation" style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td align="center" style="padding: 40px 0;">
                            <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);">
                                <!-- Header -->
                                <tr>
                                    <td style="padding: 40px 40px 20px 40px; text-align: center; background: linear-gradient(135deg, #4A6CF7 0%, #7C3AED 100%); border-radius: 16px 16px 0 0;">
                                        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">📧 SpeakAI</h1>
                                        <p style="margin: 10px 0 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Email Verification</p>
                                    </td>
                                </tr>
                                
                                <!-- Body -->
                                <tr>
                                    <td style="padding: 40px;">
                                        <h2 style="margin: 0 0 20px 0; color: #1a1a2e; font-size: 22px; font-weight: 600;">
                                            Welcome, ${userName}! 👋
                                        </h2>
                                        
                                        <p style="margin: 0 0 30px 0; color: #4a5568; font-size: 16px; line-height: 1.6;">
                                            Thank you for signing up for SpeakAI! To complete your registration and start your English learning journey, please verify your email address using the code below:
                                        </p>
                                        
                                        <!-- Verification Code Box -->
                                        <div style="background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%); border-radius: 12px; padding: 30px; text-align: center; margin: 0 0 30px 0; border: 2px dashed #4A6CF7;">
                                            <p style="margin: 0 0 10px 0; color: #64748b; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Your Verification Code</p>
                                            <div style="font-size: 42px; font-weight: 700; color: #4A6CF7; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                                                ${code}
                                            </div>
                                        </div>
                                        
                                        <p style="margin: 0 0 20px 0; color: #4a5568; font-size: 14px; line-height: 1.6;">
                                            ⏱️ This code will expire in <strong>15 minutes</strong>.
                                        </p>
                                        
                                        <div style="background-color: #dbeafe; border-left: 4px solid #3b82f6; padding: 15px 20px; border-radius: 0 8px 8px 0; margin: 0 0 30px 0;">
                                            <p style="margin: 0; color: #1e40af; font-size: 14px;">
                                                <strong>💡 Tip:</strong> If you didn't create an account with SpeakAI, you can safely ignore this email.
                                            </p>
                                        </div>
                                        
                                        <p style="margin: 0; color: #64748b; font-size: 14px;">
                                            Need help? Contact us at <a href="mailto:support@speakai.com" style="color: #4A6CF7; text-decoration: none;">support@speakai.com</a>
                                        </p>
                                    </td>
                                </tr>
                                
                                <!-- Footer -->
                                <tr>
                                    <td style="padding: 30px 40px; background-color: #f8fafc; border-radius: 0 0 16px 16px; text-align: center;">
                                        <p style="margin: 0 0 10px 0; color: #94a3b8; font-size: 12px;">
                                            © 2025 SpeakAI. All rights reserved.
                                        </p>
                                        <p style="margin: 0; color: #94a3b8; font-size: 12px;">
                                            This is an automated message. Please do not reply to this email.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`✅ Email verification code sent to ${to}`);
        return true;
    } catch (error: any) {
        console.error('❌ Failed to send email verification code:', error);
        console.error('Error details:', {
            message: error.message,
            code: error.code,
            response: error.response
        });
        return false;
    }
}

