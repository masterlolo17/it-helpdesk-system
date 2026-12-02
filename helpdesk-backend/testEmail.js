require('dotenv').config();
const { sendMail, mailEnabled } = require('./utils/mailer');

// Usage: node testEmail.js             (sends to test@example.com)
//        node testEmail.js me@mail.com (sends to a real address)
async function run() {
    if (!mailEnabled) {
        console.log('MAIL_ENABLED is not "true" in .env');
        return;
    }

    const to = process.argv[2] || 'test@example.com';

    const ok = await sendMail({
        to,
        subject: '[IT Help Desk] Test email',
        text: 'If you can read this, the email setup works.',
        html: '<p>If you can read this, the <b>email setup</b> works.</p>',
    });

    console.log(ok ? `Email sent to ${to}. Check the inbox.` : 'Email FAILED. See the message above.');
}

run();