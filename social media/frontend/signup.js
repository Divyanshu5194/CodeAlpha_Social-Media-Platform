document.addEventListener('DOMContentLoaded', () => {
    const signupForm = document.getElementById('signup-form');
    const messageBox = document.getElementById('message');

    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const emailValue = signupForm.email.value;
        const passwordValue = signupForm.password.value;
        const fullNameValue = signupForm.fullName.value;
        const usernameValue = signupForm.username.value;

        if (!emailValue || !passwordValue || !fullNameValue || !usernameValue) {
            messageBox.textContent = 'Please fill out all fields.';
            messageBox.classList.remove('hidden');
            return;
        }

        const result = await doSignup(emailValue, passwordValue, usernameValue, fullNameValue);

        messageBox.textContent = result.message;
        messageBox.classList.remove('hidden');

        if (result.success) {
            signupForm.reset();
        }
    });
});