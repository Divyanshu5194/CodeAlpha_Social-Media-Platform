document.addEventListener('DOMContentLoaded', () => {
    const signinForm = document.getElementById('signin-form');
    const messageBox = document.getElementById('message');

    signinForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const emailValue = signinForm.email.value;
        const passwordValue = signinForm.password.value;

        const result = await doSignin(emailValue, passwordValue);

        if (result.success) {
            window.location.href = 'index.html';
        } else {
            messageBox.textContent = result.message;
            messageBox.classList.remove('hidden');
        }
    });
});