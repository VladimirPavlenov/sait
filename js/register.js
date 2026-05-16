const registerButton =
    document.getElementById('register-btn');

registerButton.addEventListener(
    'click',
    register
);

async function register() {

    const username =
        document.getElementById('username').value;

    const password =
        document.getElementById('password').value;

    const error =
        document.getElementById('error');

    error.textContent = '';

    try {

        const response = await fetch(
            '/api/register',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    username,
                    password
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {

            error.textContent =
                data.error || 'Ошибка регистрации';

            return;
        }

        window.location.href =
            '/login.html';

    } catch (err) {

        console.error(err);

        error.textContent =
            'Ошибка подключения';
    }
}