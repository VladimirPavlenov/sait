const loginButton =
    document.getElementById('login-btn');

loginButton.addEventListener('click', login);

async function login() {

    const username =
        document.getElementById('username').value;

    const password =
        document.getElementById('password').value;

    const error =
        document.getElementById('error');

    error.textContent = '';

    try {

        const response = await fetch(
            '/api/login',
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
                data.error || 'Ошибка входа';

            return;
        }

        localStorage.setItem(
            'token',
            data.token
        );

        localStorage.setItem(
            'user',
            JSON.stringify(data.user)
        );

        window.location.href =
            '/main.html';

    } catch (err) {

        console.error(err);

        error.textContent =
            'Ошибка подключения';
    }
}